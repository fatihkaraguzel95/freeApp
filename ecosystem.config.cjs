module.exports = {
  apps: [
    {
      name: "freeapp-web",
      script: "node_modules/.bin/next",
      args: "start -p 3001",
      cwd: "/root/freeApp",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
      },
    },
    {
      name: "freeapp-agent",
      script: "agent/index.js",
      cwd: "/root/freeApp",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "256M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
