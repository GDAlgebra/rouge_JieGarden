import json
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent
XLSX_PATH = ROOT / "界园藏品.xlsx"
OUTPUT_PATH = ROOT / "界园藏品.json"

NS = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def column_letters_to_index(letters: str) -> int:
    value = 0
    for char in letters:
        value = value * 26 + (ord(char) - ord("A") + 1)
    return value - 1


def cell_ref_to_index(cell_ref: str) -> int:
    match = re.match(r"([A-Z]+)(\d+)", cell_ref)
    if not match:
        raise ValueError(f"Invalid cell reference: {cell_ref}")
    return column_letters_to_index(match.group(1))


def load_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []

    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    strings: list[str] = []
    for item in root.findall("a:si", NS):
        text = "".join(node.text or "" for node in item.iterfind(".//a:t", NS))
        strings.append(text)
    return strings


def read_cell_value(cell: ET.Element, shared_strings: list[str]) -> str:
    cell_type = cell.attrib.get("t")
    value_node = cell.find("a:v", NS)

    if cell_type == "inlineStr":
        return "".join(node.text or "" for node in cell.iterfind(".//a:t", NS))
    if value_node is None:
        return ""
    if cell_type == "s":
        return shared_strings[int(value_node.text)]
    return value_node.text or ""


def load_rows(xlsx_path: Path) -> list[list[str]]:
    with zipfile.ZipFile(xlsx_path) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_root = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))

    rows: list[list[str]] = []
    for row in sheet_root.findall(".//a:sheetData/a:row", NS):
        values: dict[int, str] = {}
        max_index = -1
        for cell in row.findall("a:c", NS):
            index = cell_ref_to_index(cell.attrib["r"])
            values[index] = read_cell_value(cell, shared_strings)
            max_index = max(max_index, index)
        rows.append([values.get(i, "") for i in range(max_index + 1)])
    return rows


def normalize_headers(header_row: list[str]) -> list[str]:
    headers: list[str] = []
    for index, value in enumerate(header_row):
        header = value.strip()
        if not header:
            header = f"列{index + 1}"
        headers.append(header)
    return headers


def is_section_row(row: list[str]) -> bool:
    if not row or not row[0].strip():
        return False
    first = row[0].strip()
    if first.isdigit():
        return False
    return all(not cell.strip() for cell in row[1:])


def row_to_record(
    row: list[str], headers: list[str], row_number: int, category: str
) -> dict[str, str]:
    padded = row + [""] * (len(headers) - len(row))
    record = {header: padded[index].strip() for index, header in enumerate(headers)}
    record["分类"] = category
    record["行号"] = row_number
    return record


def build_records(rows: list[list[str]]) -> list[dict[str, str]]:
    if len(rows) < 2:
        raise ValueError("Excel 内容不足，无法识别表头。")

    headers = normalize_headers(rows[1])
    records: list[dict[str, str]] = []
    current_category = ""

    for row_index, row in enumerate(rows[2:], start=3):
        padded = row + [""] * (len(headers) - len(row))
        if is_section_row(padded):
            current_category = padded[0].strip()
            continue

        if not any(cell.strip() for cell in padded):
            continue

        if not padded[1].strip():
            continue

        records.append(row_to_record(padded, headers, row_index, current_category))

    return records


def main() -> None:
    rows = load_rows(XLSX_PATH)
    records = build_records(rows)
    OUTPUT_PATH.write_text(
        json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"已生成 {OUTPUT_PATH.name}，共 {len(records)} 条记录。")


if __name__ == "__main__":
    main()
