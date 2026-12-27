# QueueLess

Patients can join a clinic queue remotely and see how many people are ahead of them. Clinic staff can call the next patient, complete a visit, or move a missed turn to the end of the queue.

[Patient portal](https://queue-less-kappa.vercel.app/#patient) · [Clinic dashboard](https://queue-less-kappa.vercel.app/#clinic) · [API health](https://queueless-backend-anxy.onrender.com/api/health)

**Stack** · React · Vite · Express · Node.js · MongoDB · Mongoose · Socket.IO

## Try it in two tabs

Use fictional names and test accounts. This is a portfolio demo. Avoid entering real patient information.

1. Open the clinic dashboard, register a test clinic and copy its generated code.
2. In a second tab, open the patient portal, register a patient and enter the clinic code.
3. Select **Call next** in the clinic tab. The patient tab should display **It’s your turn!** without a page reload.
4. Choose **Move to end** to see the token change. Call the patient again and select **Complete visit** to check the completed list.

## How a queue update works

```mermaid
sequenceDiagram
    participant C as Clinic
    participant A as Express + Socket.IO
    participant D as MongoDB
    participant P as Patient
    C->>A: Call next
    A->>D: Mark earliest waiting token as serving
    D-->>A: Updated booking
    A-->>P: queueUpdated event in clinic room
    P->>A: Request status by booking ID
    A-->>P: Token, people ahead and estimated wait
```

- **Access control** — Express checks JWTs in separate HTTP-only cookies for patients and clinics. Staff queries use the signed-in clinic’s ID. Patients must own an active booking to join its Socket.IO room.
- **Concurrency** — MongoDB increments a counter per clinic with `$inc`. Partial unique indexes limit each managed queue to one patient in consultation and one active booking per patient. Tokens can have gaps.
- **Live updates** — The event carries no patient details. Each client fetches its authorized view. If live updates fail, the dashboard falls back to periodic requests.
- **Wait estimates** — Each person ahead adds five minutes, including the current consultation. The estimate uses a fixed duration.

## Run locally

Use Node.js 24, npm and MongoDB 7+ or MongoDB Atlas.

```sh
git clone https://github.com/Ma-Ya-13/QueueLess.git
cd QueueLess
```

Create `backend/.env` with these values. Replace the secret placeholder with a fresh random value and keep this file out of Git.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/queueless
JWT_SECRET=replace_with_a_random_secret
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
PORT=5000
```

Generate a local secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

In one terminal, start the API from the repository root.

```sh
cd backend
npm ci
npm run dev
```

In a second terminal, start the React app from the repository root.

```sh
cd frontend/client
npm ci
npm run dev -- --strictPort
```

Open [the local app](http://localhost:5173) and check [API health](http://localhost:5000/api/health).

## Deployment

| Component | Host | Configuration |
| --- | --- | --- |
| React + Vite | Vercel | Root `frontend/client`, build `npm run build`, output `dist` |
| Express + Socket.IO | Render | Root `backend`, build `npm ci`, start `npm start` |
| MongoDB | Atlas | Connection string stored on the backend |

Set `VITE_API_URL` to the backend origin before building the frontend. On the backend, set `CLIENT_ORIGIN` to the exact frontend origin and `NODE_ENV` to `production`. Keep `MONGO_URI` and `JWT_SECRET` on the backend only.

## Known limitations

Clinic signup does not verify real-world clinic identity. Browsers that block third-party cookies may prevent sign-in across the two hosting domains. The demo is designed for testing with fictional data.
