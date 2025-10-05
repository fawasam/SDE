# Nginx Learning Guide

## Table of Contents

1. [What is Nginx?](#what-is-nginx)
2. [Installation](#installation)
3. [Basic Configuration](#basic-configuration)
4. [Core Concepts](#core-concepts)
5. [Common Use Cases](#common-use-cases)
6. [Advanced Configuration](#advanced-configuration)
7. [Security](#security)
8. [Performance Optimization](#performance-optimization)
9. [Troubleshooting](#troubleshooting)
10. [Best Practices](#best-practices)

## What is Nginx?

Nginx (pronounced "engine-x") is a high-performance web server, reverse proxy, and load balancer. It's known for its:

- **High Performance**: Handles thousands of concurrent connections efficiently
- **Low Memory Usage**: Event-driven architecture
- **Reliability**: Stable and widely used in production
- **Flexibility**: Can serve static files, proxy requests, and load balance

## Installation

### Ubuntu/Debian

```bash
sudo apt update
sudo apt install nginx
```

### CentOS/RHEL

```bash
sudo yum install nginx
# or for newer versions
sudo dnf install nginx
```

### macOS (Homebrew)

```bash
brew install nginx
```

### Docker

```bash
docker run -d -p 80:80 nginx
```

## Basic Configuration

### Main Configuration File

Location: `/etc/nginx/nginx.conf` (Linux) or `/usr/local/etc/nginx/nginx.conf` (macOS)

### Basic Structure

```nginx
# Main context
user www-data;
worker_processes auto;
pid /run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging
    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;

    # Basic settings
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;

    # Include server configurations
    include /etc/nginx/sites-enabled/*;
}
```

## Core Concepts

### 1. Server Blocks (Virtual Hosts)

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    root /var/www/html;
    index index.html index.htm;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

### 2. Location Blocks

```nginx
location / {
    # Matches all requests
}

location = /exact {
    # Exact match only
}

location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
    # Case-insensitive regex match
    expires 1y;
    add_header Cache-Control "public, immutable";
}

location ^~ /static/ {
    # Prefix match (takes precedence over regex)
}
```

### 3. Upstream Servers

```nginx
upstream backend {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
}
```

## Common Use Cases

### 1. Static File Server

```nginx
server {
    listen 80;
    server_name static.example.com;
    root /var/www/static;

    location / {
        try_files $uri $uri/ =404;
    }

    # Cache static assets
    location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 2. Reverse Proxy

```nginx
server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3. Load Balancing

```nginx
upstream app_servers {
    least_conn;  # Load balancing method
    server 127.0.0.1:3000 weight=3;
    server 127.0.0.1:3001 weight=2;
    server 127.0.0.1:3002 weight=1;
    server 127.0.0.1:3003 backup;  # Backup server
}

server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://app_servers;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### 4. SSL Termination

```nginx
server {
    listen 443 ssl http2;
    server_name secure.example.com;

    ssl_certificate /etc/ssl/certs/example.com.crt;
    ssl_certificate_key /etc/ssl/private/example.com.key;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name secure.example.com;
    return 301 https://$server_name$request_uri;
}
```

## Advanced Configuration

### 1. Rate Limiting

```nginx
# Define rate limit zones
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=login:10m rate=1r/s;

server {
    listen 80;
    server_name api.example.com;

    # Apply rate limiting
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://127.0.0.1:3000;
    }

    location /login {
        limit_req zone=login burst=5 nodelay;
        proxy_pass http://127.0.0.1:3000;
    }
}
```

### 2. Gzip Compression

```nginx
http {
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/json
        application/javascript
        application/xml+rss
        application/atom+xml
        image/svg+xml;
}
```

### 3. Caching

```nginx
# Define cache zones
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=my_cache:10m max_size=10g inactive=60m use_temp_path=off;

server {
    listen 80;
    server_name cache.example.com;

    location / {
        proxy_cache my_cache;
        proxy_cache_valid 200 302 10m;
        proxy_cache_valid 404 1m;
        proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;

        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
    }
}
```

### 4. WebSocket Support

```nginx
server {
    listen 80;
    server_name ws.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Security

### 1. Hide Nginx Version

```nginx
http {
    server_tokens off;
}
```

### 2. Security Headers

```nginx
server {
    listen 80;
    server_name secure.example.com;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
```

### 3. Block Malicious Requests

```nginx
server {
    listen 80;
    server_name example.com;

    # Block common attack patterns
    location ~* /(\.git|\.env|\.htaccess|\.htpasswd) {
        deny all;
        return 404;
    }

    # Block suspicious user agents
    if ($http_user_agent ~* (bot|crawler|spider|scraper)) {
        return 403;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
```

## Performance Optimization

### 1. Worker Configuration

```nginx
# Optimize for your server
worker_processes auto;  # Use all CPU cores
worker_cpu_affinity auto;

events {
    worker_connections 1024;
    use epoll;  # Linux
    multi_accept on;
}
```

### 2. Buffer Sizes

```nginx
http {
    client_body_buffer_size 128k;
    client_max_body_size 10m;
    client_header_buffer_size 1k;
    large_client_header_buffers 4 4k;
    output_buffers 1 32k;
    postpone_output 1460;
}
```

### 3. Connection Pooling

```nginx
upstream backend {
    server 127.0.0.1:3000;
    keepalive 32;
}

server {
    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }
}
```

## Troubleshooting

### Common Commands

```bash
# Test configuration
nginx -t

# Reload configuration
nginx -s reload

# Check status
systemctl status nginx

# View logs
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log

# Check processes
ps aux | grep nginx
```

### Common Issues

1. **502 Bad Gateway**

   - Check if upstream server is running
   - Verify proxy_pass URL is correct
   - Check firewall settings

2. **403 Forbidden**

   - Check file permissions
   - Verify root directory exists
   - Check SELinux/AppArmor policies

3. **404 Not Found**
   - Verify server_name matches
   - Check try_files directive
   - Ensure files exist in root directory

## Best Practices

### 1. Configuration Organization

```
/etc/nginx/
├── nginx.conf          # Main config
├── sites-available/    # Available sites
├── sites-enabled/      # Enabled sites (symlinks)
├── conf.d/            # Additional configs
└── snippets/          # Reusable config snippets
```

### 2. Use Include Statements

```nginx
# nginx.conf
http {
    include /etc/nginx/conf.d/*.conf;
    include /etc/nginx/sites-enabled/*;
}

# conf.d/security.conf
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
```

### 3. Logging Best Practices

```nginx
# Custom log format
log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                '$status $body_bytes_sent "$http_referer" '
                '"$http_user_agent" "$http_x_forwarded_for"';

access_log /var/log/nginx/access.log main;
```

### 4. Monitoring

- Use tools like `htop`, `iotop` for system monitoring
- Monitor nginx metrics with tools like Prometheus + Grafana
- Set up log rotation to prevent disk space issues
- Monitor error logs for patterns

### 5. Backup and Version Control

- Keep configuration files in version control
- Document custom configurations
- Test changes in staging before production
- Keep backups of working configurations

## Useful Resources

- [Official Nginx Documentation](https://nginx.org/en/docs/)
- [Nginx Configuration Examples](https://github.com/nginxinc/docker-nginx)
- [Nginx Performance Tuning](https://nginx.org/en/docs/http/ngx_http_core_module.html)
- [SSL Configuration Generator](https://ssl-config.mozilla.org/)

## Quick Reference

### Essential Directives

- `listen`: Port and protocol
- `server_name`: Domain names
- `root`: Document root directory
- `index`: Default files to serve
- `location`: URL matching
- `proxy_pass`: Reverse proxy destination
- `upstream`: Define backend servers
- `try_files`: File resolution order

### Common Variables

- `$uri`: Current URI
- `$args`: Query string
- `$remote_addr`: Client IP
- `$host`: Host header
- `$request_method`: HTTP method
- `$status`: Response status code
