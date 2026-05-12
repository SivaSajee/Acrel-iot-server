module.exports = {
  apps: [
    {
      name:         'acrel-iot-server',
      script:       './src/index.js',
      instances:    1,          // Single instance (MongoDB driver is not cluster-safe without session pooling)
      exec_mode:    'fork',
      watch:        false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT:     3001,
      },
      error_file:   './logs/pm2-error.log',
      out_file:     './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      restart_delay:   5000,    // Wait 5 s before restarting on crash
      max_restarts:    10,
      autorestart:     true,
    },
  ],
};
