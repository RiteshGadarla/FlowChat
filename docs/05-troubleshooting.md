
# 05 - Troubleshooting

## Errors encountered

### AccessDenied creating EKS
- Verify IAM permissions.
- Verify AWS CLI credentials.

### kubectl points to Minikube
```bash
aws eks update-kubeconfig --region ap-south-1 --name flowchat
kubectl config current-context
```

### Nodegroup creation timeout
- Check CloudFormation events.
- Verify EC2 quota.
- Try smaller instance type.

### Pods Pending: Too many pods
- Check:
```bash
kubectl describe pod <pod>
kubectl get node -o jsonpath="{.items[0].status.allocatable.pods}"
```
- Use a larger instance or add nodes.

### PVC Pending
- Install EBS CSI driver.
- Attach `AmazonEBSCSIDriverPolicy` to node IAM role.
- Restart CSI controller.

### PostgreSQL lost+found error
Set:
```yaml
PGDATA: /var/lib/postgresql/data/pgdata
```

### NodePort not reachable
- Open NodePort in EC2 security group.
- Verify service endpoints.

### ImagePull issues
- Push image to ECR.
- Use `imagePullPolicy: Always`.

## Frequently used kubectl commands

```bash
kubectl get pods
kubectl get svc
kubectl get pvc
kubectl get pv
kubectl get nodes
kubectl get rs
kubectl get deployment
kubectl get statefulset
kubectl describe pod <pod>
kubectl describe pvc <pvc>
kubectl describe node
kubectl logs <pod>
kubectl logs <pod> --previous
kubectl rollout restart deployment <name>
kubectl rollout status deployment <name>
kubectl apply -f <file>
kubectl apply -R -f k8s/
kubectl delete -f <file>
kubectl delete deployment <name>
kubectl delete service <name>
kubectl port-forward svc/backend-service 8000:8000
kubectl get endpoints
kubectl get pods -A -o wide
```
