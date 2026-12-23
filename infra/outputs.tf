output "resource_group_name" {
  description = "Tên Resource Group đã tạo"
  value       = azurerm_resource_group.ngoal.name
}

output "public_ip_address" {
  description = "Địa chỉ IP tĩnh công khai của VM"
  value       = azurerm_public_ip.ngoal.ip_address
}

output "ssh_command" {
  description = "Lệnh SSH vào máy chủ"
  value       = "ssh ${var.admin_username}@${azurerm_public_ip.ngoal.ip_address}"
}

output "web_url_sslip" {
  description = "URL Web HTTPS mẫu qua sslip.io"
  value       = "https://${replace(azurerm_public_ip.ngoal.ip_address, ".", "-")}.sslip.io"
}

output "api_health_url_sslip" {
  description = "URL kiểm tra /health của API qua sslip.io"
  value       = "https://api.${replace(azurerm_public_ip.ngoal.ip_address, ".", "-")}.sslip.io/health"
}
