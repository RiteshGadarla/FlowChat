
# 03 - AWS ECR

## Create repositories
```bash
aws ecr create-repository --repository-name backend
aws ecr create-repository --repository-name frontend
```

## Login
```bash
aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin <ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com
```

## Verify
```bash
aws ecr describe-repositories
aws ecr describe-images --repository-name backend
```
