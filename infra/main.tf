terraform {
  required_version = ">= 1.5.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.110"
    }
  }
}

provider "azurerm" {
  features {}
}

resource "azurerm_resource_group" "ngoal" {
  name     = var.resource_group_name
  location = var.location

  tags = var.tags
}

resource "azurerm_virtual_network" "ngoal" {
  name                = "vnet-ngoal"
  address_space       = ["10.0.0.0/16"]
  location            = azurerm_resource_group.ngoal.location
  resource_group_name = azurerm_resource_group.ngoal.name

  tags = var.tags
}

resource "azurerm_subnet" "app" {
  name                 = "snet-ngoal-app"
  resource_group_name  = azurerm_resource_group.ngoal.name
  virtual_network_name = azurerm_virtual_network.ngoal.name
  address_prefixes     = ["10.0.1.0/24"]
}

resource "azurerm_public_ip" "ngoal" {
  name                = "pip-vm-ngoal"
  location            = azurerm_resource_group.ngoal.location
  resource_group_name = azurerm_resource_group.ngoal.name
  allocation_method   = "Static"
  sku                 = "Standard"

  tags = var.tags
}

resource "azurerm_network_security_group" "ngoal" {
  name                = "nsg-vm-ngoal"
  location            = azurerm_resource_group.ngoal.location
  resource_group_name = azurerm_resource_group.ngoal.name

  security_rule {
    name                       = "Allow-HTTP"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "Allow-HTTPS"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "Allow-SSH-Restricted"
    priority                   = 120
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = var.admin_ssh_cidr
    destination_address_prefix = "*"
  }

  tags = var.tags
}

resource "azurerm_network_interface" "ngoal" {
  name                = "nic-vm-ngoal"
  location            = azurerm_resource_group.ngoal.location
  resource_group_name = azurerm_resource_group.ngoal.name

  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.app.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.ngoal.id
  }

  tags = var.tags
}

resource "azurerm_network_interface_security_group_association" "ngoal" {
  network_interface_id      = azurerm_network_interface.ngoal.id
  network_security_group_id = azurerm_network_security_group.ngoal.id
}

resource "azurerm_linux_virtual_machine" "ngoal" {
  name                = var.vm_name
  resource_group_name = azurerm_resource_group.ngoal.name
  location            = azurerm_resource_group.ngoal.location
  size                = var.vm_size
  admin_username      = var.admin_username

  network_interface_ids = [
    azurerm_network_interface.ngoal.id,
  ]

  admin_ssh_key {
    username   = var.admin_username
    public_key = var.ssh_public_key
  }

  os_disk {
    name                 = "osdisk-vm-ngoal"
    caching              = "ReadWrite"
    storage_account_type = "StandardSSD_LRS"
    disk_size_gb         = 30
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }

  tags = var.tags
}
