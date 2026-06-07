require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth',      require('./routes/auth'));
app.use('/api/metrics',   require('./routes/metrics'));
app.use('/api/finance',   require('./routes/finance'));
app.use('/api/projects',  require('./routes/projects'));
app.use('/api/habits',    require('./routes/habits'));
app.use('/api/personal',  require('./routes/personal'));
app.use('/api/tracker',   require('./routes/tracker'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/gas',       require('./routes/gas'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
