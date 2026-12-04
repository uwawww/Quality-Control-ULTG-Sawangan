<?php
/**
 * API pekerjaan QC (disimpan di pelaksana.sqlite agar langsung sinkron antara Pengawas & Pelaksana)
 *   GET  ?action=list    -> ambil seluruh item pekerjaan (urutan terbaru di atas)
 *   POST ?action=seed    -> isi data awal sekali saja jika tabel masih kosong
 *   POST ?action=create  -> tambah item pekerjaan baru oleh Pengawas (header X-Auth-Token)
 *   POST ?action=save    -> perbarui 1 item pekerjaan (isi dokumen/foto oleh Pelaksana atau ceklis/verifikasi Pengawas)
 *   POST ?action=bulk    -> perbarui banyak item sekaligus oleh Pengawas (centang/verifikasi massal)
 */
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

$action = (string) ($_GET['action'] ?? '');

try {
    $pdo = db_pelaksana();

    if ($action === 'list') {
        only_method('GET');
        $rows = $pdo->query('SELECT data_json FROM pekerjaan ORDER BY urutan DESC')->fetchAll();
        $jobs = [];
        foreach ($rows as $r) {
            $decoded = json_decode((string) $r['data_json'], true);
            if (is_array($decoded)) {
                $jobs[] = $decoded;
            }
        }
        json_out(['ok' => true, 'initialized' => count($jobs) > 0, 'jobs' => $jobs]);
    }

    if ($action === 'seed') {
        only_method('POST');
        if ((int) $pdo->query('SELECT COUNT(*) FROM pekerjaan')->fetchColumn() > 0) {
            json_out(['ok' => true, 'seeded' => false]);
        }
        $in = read_body();
        $jobs = $in['jobs'] ?? null;
        if (!is_array($jobs)) {
            json_out(['ok' => false, 'message' => 'Data seed tidak valid.'], 422);
        }

        $pdo->beginTransaction();
        $st = $pdo->prepare('INSERT OR IGNORE INTO pekerjaan (id, data_json, urutan, diperbarui) VALUES (?, ?, ?, ?)');
        $now = now_iso();
        $total = count($jobs);
        foreach ($jobs as $idx => $job) {
            if (!is_array($job) || empty($job['id'])) {
                continue;
            }
            // Item pertama di array mendapat urutan tertinggi agar tetap di paling atas
            $urutan = $total - $idx;
            $st->execute([
                (string) $job['id'],
                json_encode($job, JSON_UNESCAPED_UNICODE),
                $urutan,
                $now,
            ]);
        }
        $pdo->commit();
        json_out(['ok' => true, 'seeded' => true]);
    }

    if ($action === 'create') {
        only_method('POST');
        require_admin();
        $in = read_body();
        $job = $in['job'] ?? null;
        if (!is_array($job) || empty($job['id'])) {
            json_out(['ok' => false, 'message' => 'Data item pekerjaan tidak valid.'], 422);
        }
        $maxUrutan = (int) $pdo->query('SELECT COALESCE(MAX(urutan), 0) FROM pekerjaan')->fetchColumn();
        $st = $pdo->prepare('INSERT OR REPLACE INTO pekerjaan (id, data_json, urutan, diperbarui) VALUES (?, ?, ?, ?)');
        $st->execute([
            (string) $job['id'],
            json_encode($job, JSON_UNESCAPED_UNICODE),
            $maxUrutan + 1,
            now_iso(),
        ]);
        json_out(['ok' => true, 'job' => $job], 201);
    }

    if ($action === 'save') {
        only_method('POST');
        $in = read_body();
        $job = $in['job'] ?? null;
        if (!is_array($job) || empty($job['id'])) {
            json_out(['ok' => false, 'message' => 'Data item pekerjaan tidak valid.'], 422);
        }
        $id = (string) $job['id'];
        $existing = $pdo->prepare('SELECT urutan FROM pekerjaan WHERE id = ?');
        $existing->execute([$id]);
        $urutan = $existing->fetchColumn();
        if ($urutan === false) {
            $urutan = (int) $pdo->query('SELECT COALESCE(MAX(urutan), 0) FROM pekerjaan')->fetchColumn() + 1;
        }
        $st = $pdo->prepare('INSERT OR REPLACE INTO pekerjaan (id, data_json, urutan, diperbarui) VALUES (?, ?, ?, ?)');
        $st->execute([
            $id,
            json_encode($job, JSON_UNESCAPED_UNICODE),
            (int) $urutan,
            now_iso(),
        ]);
        json_out(['ok' => true, 'job' => $job]);
    }

    if ($action === 'bulk') {
        only_method('POST');
        require_admin();
        $in = read_body();
        $jobs = $in['jobs'] ?? null;
        if (!is_array($jobs)) {
            json_out(['ok' => false, 'message' => 'Data pekerjaan tidak valid.'], 422);
        }
        $pdo->beginTransaction();
        $find = $pdo->prepare('SELECT urutan FROM pekerjaan WHERE id = ?');
        $save = $pdo->prepare('INSERT OR REPLACE INTO pekerjaan (id, data_json, urutan, diperbarui) VALUES (?, ?, ?, ?)');
        $maxUrutan = (int) $pdo->query('SELECT COALESCE(MAX(urutan), 0) FROM pekerjaan')->fetchColumn();
        $now = now_iso();
        foreach ($jobs as $job) {
            if (!is_array($job) || empty($job['id'])) {
                continue;
            }
            $id = (string) $job['id'];
            $find->execute([$id]);
            $urutan = $find->fetchColumn();
            if ($urutan === false) {
                $maxUrutan++;
                $urutan = $maxUrutan;
            }
            $save->execute([$id, json_encode($job, JSON_UNESCAPED_UNICODE), (int) $urutan, $now]);
        }
        $pdo->commit();
        json_out(['ok' => true]);
    }

    if ($action === 'delete') {
        only_method('POST');
        require_admin();
        $in = read_body();
        $ids = $in['ids'] ?? (isset($in['id']) ? [$in['id']] : null);
        if (!is_array($ids) || count($ids) === 0) {
            json_out(['ok' => false, 'message' => 'ID item pekerjaan wajib diisi.'], 422);
        }
        $pdo->beginTransaction();
        $del = $pdo->prepare('DELETE FROM pekerjaan WHERE id = ?');
        foreach ($ids as $id) {
            $del->execute([(string) $id]);
        }
        $pdo->commit();
        json_out(['ok' => true, 'deleted' => count($ids)]);
    }

    json_out(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 404);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('[pekerjaan] ' . $e->getMessage());
    json_out(['ok' => false, 'message' => 'Terjadi kesalahan pada database pekerjaan.'], 500);
}
