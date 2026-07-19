# QR Gym

A web-based membership and check-in system for Universitas Sriwijaya Fitness Center. Members can register online and receive a digital gym card, while receptionists can manage memberships and record visits by scanning QR codes.

## Features

- Online member registration
- Digital membership cards with unique QR codes
- Camera-based QR check-in
- Registration approval and membership renewal
- Member directory and check-in history
- Dashboard with membership and visit statistics

## Tech Stack

- Next.js, React, and TypeScript
- Tailwind CSS
- Prisma ORM with SQLite
- NextAuth.js
- Docker

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file:

   ```env
   DATABASE_URL="file:./dev.db"
   AUTH_SECRET="replace-with-a-random-secret"
   AUTH_TRUST_HOST=true
   ```

3. Prepare and seed the database:

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For local testing, the seeded receptionist account is `admin` / `admin123`.

## Docker

Run the application with Docker Compose:

```bash
docker compose up --build
```

The application will be available at [http://localhost:3000](http://localhost:3000).

## License

This project is intended for internal use by Universitas Sriwijaya Fitness Center.
