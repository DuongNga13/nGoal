# Terraform IaC — Hạ tầng Microsoft Azure cho nGoal

Mô tả toàn bộ hạ tầng **nGoal** trên Microsoft Azure bằng **Infrastructure as Code (Terraform)**:
- Resource Group `rg-ngoal-cloud` (region `eastasia`)
- Virtual Network `10.0.0.0/16` & Subnet `10.0.1.0/24`
- Public IP tĩnh (SKU `Standard`)
- Network Security Group chỉ mở `80/tcp`, `443/tcp` và `22/tcp` (giới hạn `admin_ssh_cidr`)
- Linux VM `vm-ngoal` (`Standard_B2als_v2`, Ubuntu 24.04 LTS, OS Disk 30 GB `StandardSSD_LRS`)

## Sử dụng

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # điền ssh_public_key & admin_ssh_cidr
terraform init
terraform validate
terraform plan
terraform apply
```

> Lưu ý: Không commit file `terraform.tfvars` hoặc `*.tfstate` lên Git.

## Dọn tài nguyên sau khi chấm

```bash
terraform destroy
```
