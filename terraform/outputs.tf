output "api_url" {
  description = "URL da API"
  value       = "http://localhost:${var.backend_port}/api/health"
}

output "frontend_url" {
  description = "URL do frontend"
  value       = "http://localhost:${var.frontend_port}"
}
