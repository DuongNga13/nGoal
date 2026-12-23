variable "resource_group_name" {
  description = "Tên Azure Resource Group"
  type        = string
  default     = "rg-ngoal-cloud"
}

variable "location" {
  description = "Azure region (độ trễ thấp tới Việt Nam, khả dụng Standard_B2als_v2)"
  type        = string
  default     = "eastasia"
}

variable "vm_name" {
  description = "Tên máy ảo Linux"
  type        = string
  default     = "vm-ngoal"
}

variable "vm_size" {
  description = "Kích thước máy ảo Azure"
  type        = string
  default     = "Standard_B2als_v2"
}

variable "admin_username" {
  description = "Tài khoản quản trị SSH"
  type        = string
  default     = "azureuser"
}

variable "ssh_public_key" {
  description = "Public SSH key (truyền qua terraform.tfvars hoặc biến TF_VAR_ssh_public_key, KHÔNG commit key thật)"
  type        = string
}

variable "admin_ssh_cidr" {
  description = "Dải IP được phép SSH vào cổng 22 (khuyến nghị đặt IP tĩnh /32 của nhóm)"
  type        = string
  default     = "203.0.113.10/32"
}

variable "tags" {
  description = "Tags gắn cho toàn bộ tài nguyên Azure"
  type        = map(string)
  default = {
    project     = "nGoal"
    course      = "CloudComputing"
    environment = "production"
    managed_by  = "terraform"
  }
}
