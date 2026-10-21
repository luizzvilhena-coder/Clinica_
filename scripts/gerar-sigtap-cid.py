#!/usr/bin/env python3
"""Gera o catálogo local CID-10 x SIGTAP a partir do ZIP oficial da competência."""

import argparse
import base64
import gzip
import json
import pathlib
import re
import zipfile
from collections import defaultdict


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("arquivo_zip", help="TabelaUnificada_YYYYMM_*.zip do SIGTAP/DATASUS")
    args = parser.parse_args()
    archive = pathlib.Path(args.arquivo_zip)

    with zipfile.ZipFile(archive) as source:
        # O arquivo interno `versao` indica a versão do layout (ex.: 1.1),
        # enquanto a competência fica no nome oficial do pacote mensal.
        match = re.search(r"TabelaUnificada_(\d{6})", archive.name)
        competence = match.group(1) if match else source.read("versao").decode("latin-1").strip()
        cids: dict[str, list[str]] = {}
        for row in source.read("tb_cid.txt").decode("latin-1").splitlines():
            code, name = row[:4].strip().upper(), row[4:104].strip()
            if code and name:
                normalized = code.replace(".", "")
                display = code if len(code) <= 3 else code[:3] + "." + code[3:]
                cids[normalized] = [display, name]

        procedures: dict[str, str] = {}
        for row in source.read("tb_procedimento.txt").decode("latin-1").splitlines():
            code, name = row[:10].strip(), row[10:260].strip()
            if code and name:
                procedures[code] = name

        relations: dict[str, dict[str, bool]] = defaultdict(dict)
        for row in source.read("rl_procedimento_cid.txt").decode("latin-1").splitlines():
            procedure = row[:10].strip()
            cid = row[10:14].strip().upper().replace(".", "")
            principal = row[14:15].strip().upper() in {"S", "1", "Y"}
            if procedure in procedures and cid in cids:
                relations[cid][procedure] = principal

    payload = {
        "competencia": competence,
        "fonte": "SIGTAP/DATASUS",
        "c": cids,
        "p": procedures,
        "r": {cid: [[code, principal] for code, principal in values.items()] for cid, values in relations.items()},
    }
    compressed = gzip.compress(json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), mtime=0)
    target = pathlib.Path(__file__).resolve().parents[1] / "lib" / "sigtap-cid-data.ts"
    target.write_text(
        "// Gerado por scripts/gerar-sigtap-cid.py; SIGTAP/DATASUS competência " + competence + ".\n"
        + "export const SIGTAP_CID_DATA_GZIP_BASE64 = '"
        + base64.b64encode(compressed).decode("ascii")
        + "'\n",
        encoding="utf-8",
    )
    print(f"Catálogo gerado: {len(cids)} CIDs, {len(procedures)} procedimentos, "
          f"{sum(map(len, relations.values()))} vínculos ({len(compressed):,} bytes comprimidos).")


if __name__ == "__main__":
    main()
