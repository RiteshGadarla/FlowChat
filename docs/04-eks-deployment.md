
# 04 - EKS Deployment

## Create Cluster
```bash
eksctl create cluster --name flowchat --region ap-south-1 --nodes 1 --node-type t3.small
aws eks update-kubeconfig --region ap-south-1 --name flowchat
```

## Install EBS CSI Driver
```bash
eksctl create addon --cluster flowchat --name aws-ebs-csi-driver --region ap-south-1
aws iam attach-role-policy --role-name <NODE_ROLE> --policy-arn arn:aws:iam::aws:policy/service-role/AmazonEBSCSIDriverPolicy
kubectl delete pods -n kube-system -l app=ebs-csi-controller
```

## Deploy
```bash
kubectl apply -R -f k8s/
```

## Architecture
Frontend (Deployment) -> Backend (Deployment) -> MongoDB (StatefulSet)
                                       -> PostgreSQL (StatefulSet)
Persistent storage uses Amazon EBS via EBS CSI Driver.
