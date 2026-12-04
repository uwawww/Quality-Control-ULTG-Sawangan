<?php
/**
 * API login terpadu (Pekerja & Pengawas dalam 1 form).
 * Tetap menggunakan 2 database SQLite yang terpisah:
 *   - pengawas.sqlite (akun & riwayat login pengawas)
 *   - pelaksana.sqlite (akun & riwayat login pekerja)
 *
 * POST ?action=login {identifier, secret}
 *   -> {ok: true, role: 'admin', token, nama}
 *   -> {ok: true, role: 'pekerja', worker}
 */
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

$action = (string) ($_GET['action'] ?? '');

function unified_worker_row(array $r): array
{
    return [
        'nip' => $r['nip'],
        'name' => $r['nama'],
        'unit' => $r['unit'],
        'createdAt' => $r['dibuat_pada'],
    ];
}

function unified_log_admin(PDO $pdo, string $username, string $status, string $keterangan): void
{
    $st = $pdo->prepare(
        'INSERT INTO riwayat_login (username, status, keterangan, waktu, ip) VALUES (?, ?, ?, ?, ?)'
    );
    $st->execute([$username, $status, $keterangan, now_iso(), client_ip()]);
}

function unified_log_worker(PDO $pdo, string $nip, string $nama, string $status, string $keterangan): void
{
    $st = $pdo->prepare(
        'INSERT INTO riwayat_login (nip, nama, status, keterangan, waktu, ip) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $st->execute([$nip, $nama, $status, $keterangan, now_iso(), client_ip()]);
}

try {
    if ($action !== 'login') {
        json_out(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 404);
    }

    only_method('POST');
    $in = read_body();
    $identifier = trim((string) ($in['identifier'] ?? ''));
    $secret = (string) ($in['secret'] ?? '');
    $cleanSecret = trim($secret);

    if ($identifier === '' || $cleanSecret === '') {
        json_out([
            'ok' => false,
            'field' => $identifier === '' ? 'user' : 'pass',
            'message' => 'Nama/Username dan NIP/Password wajib diisi.',
        ], 422);
    }

    // 1. Cek database pengawas terlebih dahulu berdasarkan username
    $pdoAdmin = db_pengawas();
    $stAdmin = $pdoAdmin->prepare('SELECT * FROM akun WHERE username = ?');
    $stAdmin->execute([$identifier]);
    $admin = $stAdmin->fetch();

    if ($admin) {
        $since = gmdate('c', time() - FAILED_WINDOW_MINUTES * 60);
        $cnt = $pdoAdmin->prepare(
            "SELECT COUNT(*) FROM riwayat_login WHERE username = ? AND status = 'gagal' AND waktu > ?"
        );
        $cnt->execute([$identifier, $since]);
        if ((int) $cnt->fetchColumn() >= MAX_FAILED_ADMIN_LOGINS) {
            unified_log_admin($pdoAdmin, $identifier, 'gagal', 'Diblokir sementara (terlalu banyak percobaan)');
            json_out([
                'ok' => false,
                'field' => 'pass',
                'message' => 'Terlalu banyak percobaan gagal. Coba lagi dalam ' . FAILED_WINDOW_MINUTES . ' menit.',
            ], 429);
        }

        if (!password_verify($secret, (string) $admin['password_hash'])) {
            unified_log_admin($pdoAdmin, $identifier, 'gagal', 'Password salah');
            json_out(['ok' => false, 'field' => 'pass', 'message' => 'Password pengawas salah.'], 401);
        }

        $token = bin2hex(random_bytes(32));
        $pdoAdmin->prepare('DELETE FROM sesi WHERE kedaluwarsa <= ?')->execute([now_iso()]);
        $pdoAdmin->prepare('INSERT INTO sesi (token_hash, username, kedaluwarsa) VALUES (?, ?, ?)')->execute([
            hash('sha256', $token),
            $identifier,
            gmdate('c', time() + SESSION_HOURS * 3600),
        ]);
        unified_log_admin($pdoAdmin, $identifier, 'berhasil', 'Login pengawas berhasil');

        json_out([
            'ok' => true,
            'role' => 'admin',
            'token' => $token,
            'nama' => $admin['nama'],
        ]);
    }

    // 2. Cek database pelaksana (Nama + NIP, mendukung urutan standar maupun terbalik)
    $pdoWorker = db_pelaksana();
    $nipCandidate = strtoupper($cleanSecret);
    $stWorker = $pdoWorker->prepare('SELECT * FROM akun WHERE nip = ?');
    $stWorker->execute([$nipCandidate]);
    $worker = $stWorker->fetch();

    if ($worker) {
        if (mb_strtolower(trim((string) $worker['nama'])) !== mb_strtolower($identifier)) {
            unified_log_worker($pdoWorker, $nipCandidate, $identifier, 'gagal', 'Nama tidak sesuai dengan NIP');
            json_out([
                'ok' => false,
                'field' => 'user',
                'message' => 'Nama tidak sesuai dengan NIP yang terdaftar.',
            ], 401);
        }
        unified_log_worker($pdoWorker, $nipCandidate, (string) $worker['nama'], 'berhasil', 'Login pelaksana berhasil');
        json_out([
            'ok' => true,
            'role' => 'pekerja',
            'worker' => unified_worker_row($worker),
        ]);
    }

    // Fallback jika pelaksana menukar urutan (NIP di kolom pertama, Nama di kolom kedua)
    $nipAlt = strtoupper($identifier);
    $stAlt = $pdoWorker->prepare('SELECT * FROM akun WHERE nip = ?');
    $stAlt->execute([$nipAlt]);
    $workerAlt = $stAlt->fetch();

    if ($workerAlt) {
        if (mb_strtolower(trim((string) $workerAlt['nama'])) !== mb_strtolower($cleanSecret)) {
            unified_log_worker($pdoWorker, $nipAlt, $cleanSecret, 'gagal', 'Nama tidak sesuai dengan NIP');
            json_out([
                'ok' => false,
                'field' => 'pass',
                'message' => 'Nama tidak sesuai dengan NIP yang terdaftar.',
            ], 401);
        }
        unified_log_worker($pdoWorker, $nipAlt, (string) $workerAlt['nama'], 'berhasil', 'Login pelaksana berhasil');
        json_out([
            'ok' => true,
            'role' => 'pekerja',
            'worker' => unified_worker_row($workerAlt),
        ]);
    }

    // Tidak ditemukan di kedua database
    unified_log_worker($pdoWorker, $nipCandidate, $identifier, 'gagal', 'Akun / NIP belum terdaftar');
    json_out([
        'ok' => false,
        'field' => 'pass',
        'message' => 'Akun tidak ditemukan. Periksa Nama/Username & NIP/Password, atau buat akun pekerja baru.',
    ], 401);
} catch (Throwable $e) {
    error_log('[auth] ' . $e->getMessage());
    json_out(['ok' => false, 'message' => 'Terjadi kesalahan saat memproses login.'], 500);
}
