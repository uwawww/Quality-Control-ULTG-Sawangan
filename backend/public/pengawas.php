<?php
/**
 * API pengawas (database: pengawas.sqlite)
 *   POST ?action=login    {username, password} -> {ok, token, nama}
 *   POST ?action=logout                        -> hapus sesi (header X-Auth-Token)
 *   GET  ?action=history                       -> riwayat login pengawas (khusus pengawas)
 */
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

$action = (string) ($_GET['action'] ?? '');

function log_admin_login(PDO $pdo, string $username, string $status, string $keterangan): void
{
    $st = $pdo->prepare(
        'INSERT INTO riwayat_login (username, status, keterangan, waktu, ip) VALUES (?, ?, ?, ?, ?)'
    );
    $st->execute([$username, $status, $keterangan, now_iso(), client_ip()]);
}

try {
    $pdo = db_pengawas();

    if ($action === 'login') {
        only_method('POST');
        $in = read_body();
        $username = trim((string) ($in['username'] ?? ''));
        $password = (string) ($in['password'] ?? '');

        if ($username === '' || $password === '' || mb_strlen($username) > 64) {
            json_out(['ok' => false, 'message' => 'Username dan password wajib diisi.'], 422);
        }

        // Batasi percobaan gagal beruntun (anti tebak password)
        $since = gmdate('c', time() - FAILED_WINDOW_MINUTES * 60);
        $cnt = $pdo->prepare(
            "SELECT COUNT(*) FROM riwayat_login WHERE username = ? AND status = 'gagal' AND waktu > ?"
        );
        $cnt->execute([$username, $since]);
        if ((int) $cnt->fetchColumn() >= MAX_FAILED_ADMIN_LOGINS) {
            log_admin_login($pdo, $username, 'gagal', 'Diblokir sementara (terlalu banyak percobaan)');
            json_out([
                'ok' => false,
                'message' => 'Terlalu banyak percobaan gagal. Coba lagi dalam ' . FAILED_WINDOW_MINUTES . ' menit.',
            ], 429);
        }

        $st = $pdo->prepare('SELECT * FROM akun WHERE username = ?');
        $st->execute([$username]);
        $akun = $st->fetch();

        if (!$akun) {
            password_verify($password, '$2y$10$usesomesillystringforsalt$'); // samakan waktu respons
            log_admin_login($pdo, $username, 'gagal', 'Username tidak terdaftar');
            json_out(['ok' => false, 'message' => 'Username atau password salah.'], 401);
        }
        if (!password_verify($password, (string) $akun['password_hash'])) {
            log_admin_login($pdo, $username, 'gagal', 'Password salah');
            json_out(['ok' => false, 'message' => 'Username atau password salah.'], 401);
        }

        // Buat sesi baru
        $token = bin2hex(random_bytes(32));
        $pdo->prepare('DELETE FROM sesi WHERE kedaluwarsa <= ?')->execute([now_iso()]);
        $pdo->prepare('INSERT INTO sesi (token_hash, username, kedaluwarsa) VALUES (?, ?, ?)')->execute([
            hash('sha256', $token),
            $username,
            gmdate('c', time() + SESSION_HOURS * 3600),
        ]);
        log_admin_login($pdo, $username, 'berhasil', 'Login pengawas berhasil');

        json_out(['ok' => true, 'token' => $token, 'nama' => $akun['nama']]);
    }

    if ($action === 'logout') {
        only_method('POST');
        $token = (string) ($_SERVER['HTTP_X_AUTH_TOKEN'] ?? '');
        if ($token !== '') {
            $pdo->prepare('DELETE FROM sesi WHERE token_hash = ?')->execute([hash('sha256', $token)]);
        }
        json_out(['ok' => true]);
    }

    if ($action === 'history') {
        only_method('GET');
        require_admin();
        $rows = $pdo->query(
            'SELECT id, username, status, keterangan, waktu FROM riwayat_login ORDER BY id DESC LIMIT 300'
        )->fetchAll();
        json_out(['ok' => true, 'rows' => $rows]);
    }

    json_out(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 404);
} catch (Throwable $e) {
    error_log('[pengawas] ' . $e->getMessage());
    json_out(['ok' => false, 'message' => 'Terjadi kesalahan pada database pengawas.'], 500);
}
