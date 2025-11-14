module.exports = {
  apps: [
    // Backend - Node.js/Express API
    {
      name: 'vigilancia-backend',
      cwd: './backend',
      script: 'dist/index.js',
      env: {
        NODE_ENV: 'production',
      },
      instances: 2,
      exec_mode: 'cluster',
      max_memory_restart: '500M',
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_restarts: 10,
      min_uptime: '10s',
    },

    // ML Service - Python/FastAPI
    {
      name: 'vigilancia-ml',
      cwd: './ml-service',
      interpreter: './venv/bin/python',
      script: './venv/bin/uvicorn',
      args: 'src.app:app --host 0.0.0.0 --port 8000 --workers 2',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '1G',
      error_file: './logs/ml-error.log',
      out_file: './logs/ml-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      min_uptime: '10s',
    },
  ],
};
