#!/bin/bash
# Pasang awanesia-ctl di dalam container hosting-server. Aman dijalankan ulang.
# Pemakaian: sudo bash server/install.sh awanesia.my.id
set -euo pipefail

DOMAIN="${1:-}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[[ $EUID -eq 0 ]] || { echo "Jalankan sebagai root."; exit 1; }
[[ "$DOMAIN" =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]] || { echo "Pemakaian: $0 domain-anda.my.id"; exit 1; }
[[ -f /usr/local/lsws/conf/httpd_config.conf ]] || { echo "OpenLiteSpeed belum terpasang (Tahap 1.1 Bagian 3)."; exit 1; }
command -v python3 >/dev/null && command -v sudo >/dev/null || { echo "Pasang dulu: apt install -y python3 sudo"; exit 1; }

groupadd -f hostingusers
install -d -m 700 /etc/awanesia /etc/awanesia/accounts /var/backups/awanesia
install -d -m 755 /var/log/awanesia /var/www/awanesia-suspended
install -m 644 "$HERE/suspended.html" /var/www/awanesia-suspended/index.html
install -o root -g root -m 755 "$HERE/awanesia-ctl" /usr/local/sbin/awanesia-ctl

if [[ ! -f /etc/awanesia/ctl.json ]]; then
  cat > /etc/awanesia/ctl.json <<JSON
{
  "platform_domain": "$DOMAIN",
  "listener": "HTTP",
  "lsphp": "/usr/local/lsws/lsphp83/bin/lsphp",
  "reserved": ["www", "mail", "panel", "admin", "api", "ftp", "ns1", "ns2", "term", "phpmyadmin", "pma"]
}
JSON
  chmod 600 /etc/awanesia/ctl.json
fi

# "" = panel tidak boleh memberi argumen apa pun; perintah hanya lewat stdin.
TMP="$(mktemp)"
echo 'nobody ALL=(root) NOPASSWD: /usr/local/sbin/awanesia-ctl ""' > "$TMP"
visudo -cf "$TMP" >/dev/null
install -o root -g root -m 440 "$TMP" /etc/sudoers.d/awanesia
rm -f "$TMP"

echo "Selesai. Domain: $(python3 -Ic 'import json;print(json.load(open("/etc/awanesia/ctl.json"))["platform_domain"])')"
