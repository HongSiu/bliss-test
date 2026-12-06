# User API

NestJS service for the Bliss Registry. See the repository README for how to run it.

`POST /auth/login` issues a bearer token. `GET /users` and `GET /users/:id` require that token. HKID numbers are masked unless the caller’s role is `ADMIN`.
