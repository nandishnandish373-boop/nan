# ONE PIECE – Grand Line Ultimate Body OS

## Run Locally in VS Code

### Prerequisites
- [Node.js](https://nodejs.org/) 20 or newer (includes `npm`)
- [VS Code](https://code.visualstudio.com/)
- Microsoft Edge (or Chrome) for full Web Bluetooth support on `http://localhost:3000`

### Steps
1. Open this project folder in **VS Code** (`File` → `Open Folder...`).
2. Open the integrated terminal (`Ctrl+\``) and install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your local values:
   - `GEMINI_API_KEY` — required for JARVIS AI features
   - `APP_URL=http://localhost:3000`
   > `.env` is already listed in `.gitignore`, so your key stays private on your machine.
4. Start the app either way:
   - **One-key launch:** Press **F5** in VS Code to start the server and automatically open `http://localhost:3000` in **Microsoft Edge**.
   - **Terminal launch:** Run:
     ```bash
     npm run dev
     ```
     Then open `http://localhost:3000` in Microsoft Edge.

### Useful Commands
- `npm run dev` — starts the Express API + Vite frontend on `http://localhost:3000`
- `npm run build` — builds the production frontend bundle into `dist/`
- `npm start` — runs the server entry point directly
- `npm run lint` — runs TypeScript type checking (`tsc --noEmit`)

### Firebase Auth Note
If you sign in with Google on `http://localhost:3000`, make sure `localhost` is listed under **Authorized domains** in your Firebase Console (`Authentication` → `Settings` → `Authorized domains`).
