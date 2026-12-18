"""Create an untrusted, loopback-only certificate for the local proxy."""
from datetime import datetime, timedelta, timezone
from ipaddress import ip_address
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID

path = Path(__file__).resolve().parents[1] / ".tools" / "certs"
path.mkdir(parents=True, exist_ok=True)
crt_path = path / "local.crt"
key_path = path / "local.key"
if crt_path.exists() or key_path.exists():
    raise SystemExit("Certificate or key already exists. Keep the existing pair or choose a new local directory.")

key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
identity = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "localhost")])
now = datetime.now(timezone.utc)
crt = (x509.CertificateBuilder().subject_name(identity).issuer_name(identity)
       .public_key(key.public_key()).serial_number(x509.random_serial_number())
       .not_valid_before(now - timedelta(minutes=5)).not_valid_after(now + timedelta(days=30))
       .add_extension(x509.SubjectAlternativeName([
           x509.DNSName("localhost"), x509.IPAddress(ip_address("127.0.0.1"))
       ]), critical=False).sign(key, hashes.SHA256()))
with key_path.open("xb") as file:
    file.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                 serialization.NoEncryption()))
with crt_path.open("xb") as file:
    file.write(crt.public_bytes(serialization.Encoding.PEM))
print("Created a local certificate and key under .tools/certs.")
