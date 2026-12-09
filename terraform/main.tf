# Infraestrutura como código: rede + imagens + contêineres da aplicação AVA1.

resource "docker_network" "ava1" {
  name = "ava1-net"
}

resource "docker_volume" "backend_logs" {
  name = "ava1-backend-logs"
}

# ---------- Backend ----------
resource "docker_image" "backend" {
  name = "ava1-backend:${var.app_version}"

  build {
    context = "${path.module}/../backend"
  }

  # Reconstrói a imagem quando qualquer arquivo do backend mudar
  triggers = {
    dir_sha1 = sha1(join("", [for f in fileset("${path.module}/../backend/src", "**/*.js") : filesha1("${path.module}/../backend/src/${f}")]))
  }
}

resource "docker_container" "backend" {
  name    = "ava1-backend"
  image   = docker_image.backend.image_id
  restart = "unless-stopped"

  env = [
    "NODE_ENV=production",
    "PORT=3000",
    "LOG_DIR=/app/logs",
  ]

  ports {
    internal = 3000
    external = var.backend_port
  }

  volumes {
    volume_name    = docker_volume.backend_logs.name
    container_path = "/app/logs"
  }

  networks_advanced {
    name    = docker_network.ava1.name
    aliases = ["backend"]
  }

  healthcheck {
    test     = ["CMD", "node", "-e", "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
    interval = "30s"
    timeout  = "3s"
    retries  = 3
  }
}

# ---------- Frontend ----------
resource "docker_image" "frontend" {
  name = "ava1-frontend:${var.app_version}"

  build {
    context = "${path.module}/../frontend"
  }

  triggers = {
    index_sha1 = filesha1("${path.module}/../frontend/index.html")
  }
}

resource "docker_container" "frontend" {
  name    = "ava1-frontend"
  image   = docker_image.frontend.image_id
  restart = "unless-stopped"

  ports {
    internal = 80
    external = var.frontend_port
  }

  networks_advanced {
    name = docker_network.ava1.name
  }

  depends_on = [docker_container.backend]
}
