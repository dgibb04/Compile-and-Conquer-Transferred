// server.js
import './config/env.js';
import app from './app.js';


const PORT = 4000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
