variable "app_version" {
  description = "Tag das imagens Docker"
  type        = string
  default     = "1.0.0"
}

variable "backend_port" {
  description = "Porta do host para a API"
  type        = number
  default     = 3000
}

variable "frontend_port" {
  description = "Porta do host para o frontend"
  type        = number
  default     = 8080
}
