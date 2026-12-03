<?php
/**
 * Bootstrap backend Monitoring QC ULTG Sawangan (PHP 7.4+).
 *
 * Dua database SQLite yang TERPISAH (disimpan di backend/data/, di luar folder publik):
 *   - pelaksana.sqlite : akun pelaksana + riwayat login pelaksana
 *   - pengawas.sqlite  : akun pengawas + riwayat login pengawas + sesi login
 *
 * Akun pengawas bawaan: username "admin1234", password "admin4321"
 * (password disimpan sebagai hash bcrypt via password_hash()).
 */
declare(strict_types=1);

date_default_timezone_set('UTC');

const DATA_DIR = __DIR__ . '/../data';
const SESSION_HOURS = 8;
const MAX_FAILED_ADMIN_LOGINS = 5;      // percobaan gagal ...
const FAILED_WINDOW_MINUTES = 10;       // ... dalam rentang waktu ini -> sementara diblokir

/** Kirim respons JSON lalu hentikan skrip */
function json_out(array $data, int $status = 200)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Baca body JSON dari request */
function read_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function only_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        json_out(['ok' => false, 'message' => 'Metode request tidak diizinkan.'], 405);
    }
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '');
}

function now_iso(): string
{
    return gmdate('c');
}

function open_sqlite(string $file): PDO
{
    if (!is_dir(DATA_DIR) && !mkdir(DATA_DIR, 0775, true) && !is_dir(DATA_DIR)) {
        json_out(['ok' => false, 'message' => 'Folder database tidak dapat dibuat.'], 500);
    }
    $pdo = new PDO('sqlite:' . DATA_DIR . '/' . $file);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA journal_mode = WAL');
    return $pdo;
}

/** DATABASE 1 — pelaksana */
function db_pelaksana(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $pdo = open_sqlite('pelaksana.sqlite');
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS akun (
            nip         TEXT PRIMARY KEY,
            nama        TEXT NOT NULL,
            unit        TEXT NOT NULL DEFAULT 'ULTG Sawangan',
            dibuat_pada TEXT NOT NULL
        )"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS riwayat_login (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            nip        TEXT NOT NULL,
            nama       TEXT NOT NULL,
            status     TEXT NOT NULL CHECK (status IN ('berhasil', 'gagal')),
            keterangan TEXT NOT NULL,
            waktu      TEXT NOT NULL,
            ip         TEXT
        )"
    );
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_pelaksana_riwayat_waktu ON riwayat_login (waktu)');
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS pekerjaan (
            id         TEXT PRIMARY KEY,
            data_json  TEXT NOT NULL,
            urutan     INTEGER NOT NULL,
            diperbarui TEXT NOT NULL
        )"
    );
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_pekerjaan_urutan ON pekerjaan (urutan DESC)');
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS berkas (
            id             TEXT PRIMARY KEY,
            nama_asli      TEXT NOT NULL,
            mime           TEXT NOT NULL,
            ukuran_asli    INTEGER NOT NULL,
            ukuran_kompres INTEGER NOT NULL,
            sha256         TEXT NOT NULL,
            diunggah_pada  TEXT NOT NULL
        )"
    );

    // Akun pelaksana bawaan
    if ((int) $pdo->query('SELECT COUNT(*) FROM akun')->fetchColumn() === 0) {
        $st = $pdo->prepare('INSERT INTO akun (nip, nama, unit, dibuat_pada) VALUES (?, ?, ?, ?)');
        $st->execute(['9021345ZY', 'Joshua', 'ULTG Sawangan', now_iso()]);
    }
    return $pdo;
}

/** DATABASE 2 — pengawas */
function db_pengawas(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $pdo = open_sqlite('pengawas.sqlite');
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS akun (
            username      TEXT PRIMARY KEY,
            nama          TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            dibuat_pada   TEXT NOT NULL
        )"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS riwayat_login (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            username   TEXT NOT NULL,
            status     TEXT NOT NULL CHECK (status IN ('berhasil', 'gagal')),
            keterangan TEXT NOT NULL,
            waktu      TEXT NOT NULL,
            ip         TEXT
        )"
    );
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS sesi (
            token_hash  TEXT PRIMARY KEY,
            username    TEXT NOT NULL,
            kedaluwarsa TEXT NOT NULL
        )'
    );
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_pengawas_riwayat_waktu ON riwayat_login (waktu)');

    // Akun pengawas bawaan: admin1234 / admin4321
    if ((int) $pdo->query('SELECT COUNT(*) FROM akun')->fetchColumn() === 0) {
        $st = $pdo->prepare('INSERT INTO akun (username, nama, password_hash, dibuat_pada) VALUES (?, ?, ?, ?)');
        $st->execute([
            'admin1234',
            'Pengawas ULTG Sawangan',
            password_hash('admin4321', PASSWORD_DEFAULT),
            now_iso(),
        ]);
    }
    return $pdo;
}

/** Wajib login sebagai pengawas (token dikirim lewat header X-Auth-Token). Mengembalikan username. */
function require_admin(): string
{
    $token = (string) ($_SERVER['HTTP_X_AUTH_TOKEN'] ?? '');
    if ($token === '') {
        json_out(['ok' => false, 'message' => 'Akses ditolak. Silakan login sebagai pengawas.'], 401);
    }
    $pdo = db_pengawas();
    $st = $pdo->prepare('SELECT username FROM sesi WHERE token_hash = ? AND kedaluwarsa > ?');
    $st->execute([hash('sha256', $token), now_iso()]);
    $username = $st->fetchColumn();
    if ($username === false) {
        json_out(['ok' => false, 'message' => 'Sesi pengawas berakhir. Silakan login kembali.'], 401);
    }
    return (string) $username;
}
