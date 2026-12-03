# FlowChat Production Deployment Guide

> Production deployment guide for FlowChat using Docker, Amazon ECR, Amazon EKS, Kubernetes, MongoDB StatefulSet, PostgreSQL StatefulSet and Amazon EBS Persistent Volumes.

---

# Table of Contents

1. Architecture
2. Prerequisites
3. AWS Account Setup
4. IAM User Setup
5. Install Required Tools
6. Configure AWS CLI
7. Create ECR Repositories
8. Build Docker Images
9. Push Images
10. Create EKS Cluster
11. Configure kubectl
12. Create Node Group
13. Install EBS CSI Driver
14. Deploy Kubernetes Resources
15. Verify Deployment
16. Access Application
17. Troubleshooting
18. Common Errors
19. Cleanup
20. Best Practices

---

# Architecture

```
                        Internet
                            │
                     NodePort / LoadBalancer
                            │
                     Frontend Deployment
                            │
                     Backend Deployment
                     │                 │
                     │                 │
             MongoDB StatefulSet   PostgreSQL StatefulSet
                     │                 │
                  Amazon EBS Persistent Volumes
                            │
                         Amazon EKS
```

---

# Components

| Component | Technology |
|------------|------------|
| Frontend | React + Nginx |
| Backend | FastAPI |
| MongoDB | MongoDB 8 |
| PostgreSQL | PostgreSQL 15 |
| Container Runtime | Docker |
| Registry | Amazon ECR |
| Orchestration | Amazon EKS |
| Persistent Storage | Amazon EBS |
| Provisioner | AWS EBS CSI Driver |

---

# Prerequisites

- AWS Account
- Docker Desktop
- AWS CLI
- kubectl
- eksctl
- Git

Verify installation

```bash
docker --version
aws --version
kubectl version --client
eksctl version
```

---

# AWS Account Setup

Never use the root account.

Create an IAM User.

AWS Console

IAM

↓

Users

↓

Create User

Enable

- Programmatic Access

Create an Access Key.

---

# Required IAM Permissions

The deployment user should have permissions for

- Amazon EKS
- Amazon EC2
- Amazon ECR
- CloudFormation
- IAM
- Auto Scaling
- VPC
- Amazon SSM

Simplest option while learning

AdministratorAccess

Production

Create a least privilege policy.

---

# Configure AWS CLI

```
aws configure
```

Enter

```
Access Key
Secret Key
Region
Output Format
```

Verify

```
aws sts get-caller-identity
```

---

# Create ECR Repositories

Backend

```
aws ecr create-repository --repository-name backend
```

Frontend

```
aws ecr create-repository --repository-name frontend
```

Verify

```
aws ecr describe-repositories
```

---

# Login to ECR

```
aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com
```

---

# Build Docker Images

Backend

```
docker build -t flowchat-backend .
```

Frontend

```
docker build -t flowchat-frontend .
```

---

# Tag Images

Backend

```
docker tag flowchat-backend:latest <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/backend:v1
```

Frontend

```
docker tag flowchat-frontend:latest <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/frontend:v1
```

---

# Push Images

Backend

```
docker push <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/backend:v1
```

Frontend

```
docker push <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/frontend:v1
```

Verify

```
aws ecr describe-images --repository-name backend
```

---

# Create EKS Cluster

```
eksctl create cluster \
--name flowchat \
--region ap-south-1 \
--nodes 1 \
--node-type t3.small
```

If cluster exists without worker nodes

```
eksctl create nodegroup \
--cluster flowchat \
--name workers \
--region ap-south-1 \
--node-type t3.small \
--nodes 1
```

---

# Configure kubectl

```
aws eks update-kubeconfig --region ap-south-1 --name flowchat
```

Verify

```
kubectl get nodes
```

---

# Install Amazon EBS CSI Driver

```
eksctl create addon \
--cluster flowchat \
--name aws-ebs-csi-driver
```

Attach policy

```
AmazonEBSCSIDriverPolicy
```

to the worker node IAM Role.

Restart controller

```
kubectl delete pods -n kube-system -l app=ebs-csi-controller
```

Verify

```
kubectl get pods -n kube-system
```

Controller should become

```
Running
```

---

# Kubernetes Resources

Frontend

Deployment

Service

Backend

Deployment

Service

MongoDB

StatefulSet

Headless Service

VolumeClaimTemplate

PostgreSQL

StatefulSet

Headless Service

VolumeClaimTemplate

ConfigMaps

Secrets

---

# Why StatefulSets

Databases require

- Stable Pod Name
- Stable DNS
- Stable Storage
- Ordered Startup
- Persistent Identity

Therefore

MongoDB

↓

StatefulSet

PostgreSQL

↓

StatefulSet

---

# Why Headless Services

```
clusterIP: None
```

Required for StatefulSets.

Each Pod receives a stable hostname

```
mongodb-0.mongodb-service

postgres-0.postgres-service
```

instead of load balancing.

---

# PostgreSQL Configuration

Set

```
PGDATA=/var/lib/postgresql/data/pgdata
```

Without this PostgreSQL fails because

```
lost+found
```

exists in the mounted volume.

---

# Backend Configuration

Database

```
postgresql://admin:password@postgres-service:5432/postgres
```

Mongo

```
mongodb://admin:password@mongodb-service:27017/conversational_bi?authSource=admin
```

Never use

```
localhost
```

inside Kubernetes.

---

# Deploy

```
kubectl apply -R -f k8s/
```

Verify

```
kubectl get pods
kubectl get svc
kubectl get pvc
kubectl get statefulsets
kubectl get deployments
```

PVCs must become

```
Bound
```

Pods must become

```
Running
```

---

# Verify Services

```
kubectl get svc
```

NodePort example

```
80:30080
```

---

# Get Node Public IP

```
aws ec2 describe-instances \
--filters Name=tag:eks:nodegroup-name,Values=workers \
--query "Reservations[].Instances[].PublicIpAddress"
```

Open

```
http://PUBLIC_IP:30080
```

---

# Troubleshooting

## AccessDenied

Cause

IAM permissions

Fix

Grant required permissions.

---

## Cluster Creation Failed

Check

CloudFormation

IAM

Region

Quotas

---

## NodeGroup stuck

Check

```
aws eks describe-nodegroup
```

CloudFormation Events

---

## Too many pods

Symptoms

```
Pending

Too many pods
```

Cause

t3.micro supports very few pods.

Solution

Use

```
t3.small
```

---

## PVC Pending

Check

```
kubectl get pvc
```

Verify

EBS CSI Driver

Verify

AmazonEBSCSIDriverPolicy

Restart controller

---

## CSI Driver CrashLoop

Usually IAM issue.

Attach

```
AmazonEBSCSIDriverPolicy
```

Restart controller.

---

## PostgreSQL Crash

Error

```
lost+found
```

Fix

```
PGDATA
```

---

## clusterIP immutable

Cannot change

```
ClusterIP

↓

Headless
```

Delete Service.

Recreate.

---

## Image not updating

Set

```
imagePullPolicy: Always
```

---

## NodePort inaccessible

Verify

Security Group

Open

```
30080
```

---

## Backend cannot connect to MongoDB

Do NOT use

```
localhost
```

Use

```
mongodb-service
```

---

# Frequently Used kubectl Commands

```
kubectl get pods
kubectl get svc
kubectl get pvc
kubectl get pv
kubectl get deployments
kubectl get statefulsets
kubectl get nodes
kubectl describe pod POD
kubectl describe pvc PVC
kubectl describe node NODE
kubectl logs POD
kubectl logs POD --previous
kubectl rollout restart deployment backend
kubectl rollout restart deployment frontend
kubectl get endpoints
kubectl get pods -A
kubectl apply -R -f k8s/
kubectl delete -R -f k8s/
```

---

# Cleanup

Delete Kubernetes Resources

```
kubectl delete -R -f k8s/
```

Delete Cluster

```
eksctl delete cluster --name flowchat --region ap-south-1
```

Delete ECR

```
aws ecr delete-repository --repository-name backend --force
aws ecr delete-repository --repository-name frontend --force
```

Verify

Delete leftover

- EBS Volumes
- Snapshots
- Load Balancers
- Elastic IPs

to avoid charges.

---

# Best Practices

- Use Deployments for stateless services.
- Use StatefulSets for databases.
- Use Headless Services for StatefulSets.
- Store secrets in Kubernetes Secrets or AWS Secrets Manager.
- Use LoadBalancer or Ingress instead of NodePort in production.
- Enable Horizontal Pod Autoscaling.
- Use GitHub Actions for CI/CD.
- Monitor with Prometheus and Grafana.
- Use CloudWatch for centralized logging.
- Keep images versioned (`v1`, `v2`, …) instead of relying on `latest`.
- Regularly back up database volumes.

---

# Final Deployment Checklist

- [ ] AWS CLI configured
- [ ] IAM permissions verified
- [ ] ECR repositories created
- [ ] Images built and pushed
- [ ] EKS cluster created
- [ ] Node group created
- [ ] EBS CSI driver installed
- [ ] IAM policy attached for CSI driver
- [ ] Kubernetes manifests applied
- [ ] Pods in Running state
- [ ] PVCs in Bound state
- [ ] Services created
- [ ] Frontend accessible
- [ ] Backend healthy
- [ ] MongoDB reachable
- [ ] PostgreSQL reachable
- [ ] Cleanup procedure documented
