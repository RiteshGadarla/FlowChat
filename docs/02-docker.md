
# 02 - Docker

## Backend
```bash
docker build -t flowchat-backend .
docker tag flowchat-backend:latest <ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/backend:v1
docker push <ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/backend:v1
```

## Frontend
```bash
docker build -t flowchat-frontend .
docker tag flowchat-frontend:latest <ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/frontend:v1
docker push <ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/frontend:v1
```

Use `imagePullPolicy: Always` in EKS.
