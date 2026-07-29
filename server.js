require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const productRoutes = require('./routes/productRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

app.use(cors());
// Menangkap raw body (req.rawBody) sekaligus dengan parsing JSON -- dibutuhkan
// untuk memverifikasi signature webhook Tripay (X-Callback-Signature) yang
// dihitung dari body mentah, bukan dari object JSON yang sudah di-parse ulang.
app.use(express.json({
    verify: (req, res, buf) => { req.rawBody = buf.toString('utf8'); }
}));
app.use(express.urlencoded({ extended: true }));

// File statis (index.html, dashboard.html, dan semua asset upload)
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/products', productRoutes);
app.use('/api', dashboardRoutes); // /api/me, /api/sales, dst
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);

// Halaman utama
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/dashboard.html', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));

// Auto-seed akun admin default (admin / admin1234) jika tabel admins masih kosong
async function seedAdmin() {
    try {
        const [rows] = await pool.query('SELECT COUNT(*) AS total FROM admins');
        if (rows[0].total === 0) {
            const hash = await bcrypt.hash('admin1234', 10);
            await pool.query('INSERT INTO admins (username, password_hash) VALUES (?, ?)', ['admin', hash]);
            console.log('✔ Akun admin default dibuat -> username: admin | password: admin1234');
            console.log('  SEGERA GANTI PASSWORD INI setelah login pertama kali!');
        }
    } catch (err) {
        console.error('Gagal seeding admin (pastikan database & tabel sudah dibuat dari sql/schema.sql):', err.message);
    }
}

// Job ringan: setiap jam, tandai langganan yang sudah lewat tanggal aktif sebagai 'expired'
async function expireOldSubscriptions() {
    try {
        await pool.query(
            `UPDATE users SET status = 'expired' WHERE status = 'active' AND subscription_end IS NOT NULL AND subscription_end < NOW()`
        );
    } catch (err) {
        console.error('Gagal cek langganan kedaluwarsa:', err.message);
    }
}
setInterval(expireOldSubscriptions, 60 * 60 * 1000);

// Job ringan: setiap 15 menit, hapus otomatis pendaftaran yang BELUM BAYAR (status 'pending')
// jika sudah lebih dari 24 jam sejak didaftarkan. Data ini otomatis hilang dari database,
// sehingga otomatis tidak muncul lagi di tabel Admin Panel (history payment & payments-nya
// ikut terhapus karena relasi ON DELETE CASCADE di sql/schema.sql).
async function cleanupUnpaidRegistrations() {
    try {
        const [result] = await pool.query(
            `DELETE FROM users WHERE status = 'pending' AND created_at < (NOW() - INTERVAL 24 HOUR)`
        );
        if (result.affectedRows > 0) {
            console.log(`🧹 ${result.affectedRows} pendaftaran belum bayar (>24 jam) otomatis dihapus.`);
        }
    } catch (err) {
        console.error('Gagal membersihkan pendaftaran belum bayar:', err.message);
    }
}
setInterval(cleanupUnpaidRegistrations, 15 * 60 * 1000);

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    await seedAdmin();
    await cleanupUnpaidRegistrations();
    console.log(`🚀 StrukMewah server berjalan di http://localhost:${PORT}`);
});
