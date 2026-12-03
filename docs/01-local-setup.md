
# 01 - Local Setup

## Prerequisites
- AWS Account
- Docker Desktop
- kubectl
- eksctl
- AWS CLI
- Git

## Create IAM User
1. AWS Console → IAM → Users → Create User.
2. Enable programmatic access.
3. Create a group (e.g. `FlowChat-Deployment`).
4. Attach permissions (or equivalent least-privilege policies):
   - AmazonEKSClusterPolicy
   - AmazonEKSWorkerNodePolicy
   - AmazonEC2FullAccess
   - AmazonEC2ContainerRegistryFullAccess
   - IAMFullAccess (or scoped IAM permissions)
   - CloudFormationFullAccess
   - AutoScalingFullAccess
   - AmazonVPCFullAccess
5. Create Access Key.

## Configure CLI
```bash
aws configure
aws sts get-caller-identity
```

## Install tools
```bash
kubectl version --client
eksctl version
docker --version
aws --version
```
