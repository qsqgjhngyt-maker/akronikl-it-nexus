"""Build editable Word documents and portable course inputs from authored pages."""

import hashlib
import json
import re
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from PIL import Image


def xml(name, **attrs):
    node = OxmlElement(f"w:{name}")
    for key, value in attrs.items():
        node.set(qn(f"w:{key}"), str(value))
    return node


def style(doc, name, size, color, *, before=0, after=0, bold=False):
    styles = doc.styles
    entry = styles[name] if name in styles else styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
    entry.font.name = "Segoe UI"
    entry.font.size = Pt(size)
    entry.font.color.rgb = RGBColor.from_string(color)
    entry.font.bold = bold
    entry.paragraph_format.space_before = Pt(before)
    entry.paragraph_format.space_after = Pt(after)
    entry.paragraph_format.line_spacing = 1.16
    return entry


ENGINEERING_ID = re.compile(r"\b((?:UX|S|AC|CR)-\d{2}(?:[–/]\d{2})?)")


def add_cell_text(paragraph, value, preserve_ids):
    if not preserve_ids:
        return paragraph.add_run(value)
    run = paragraph.add_run()
    for index, part in enumerate(ENGINEERING_ID.split(value)):
        if index % 2 == 0:
            run.add_text(part)
        else:
            head, tail = part.split("-", 1)
            run.add_text(head)
            run._r.append(xml("noBreakHyphen"))
            run.add_text(tail)
    return run


def add_table(doc, headers, rows, ratios, preserve_ids):
    table = doc.add_table(rows=0, cols=len(headers))
    table.autofit = False
    widths = [Mm(168 * ratio / 100) for ratio in ratios]
    for column, width in zip(table.columns, widths):
        column.width = width
    borders = xml("tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        borders.append(xml(side, val="single", sz=5, color="CBD8E2"))
    table._tbl.tblPr.append(borders)
    margin = xml("tblCellMar")
    for side in ("top", "bottom", "left", "right"):
        margin.append(xml(side, w=95, type="dxa"))
    table._tbl.tblPr.append(margin)
    for index, text in enumerate([headers, *rows]):
        row = table.add_row()
        row._tr.get_or_add_trPr().append(xml("cantSplit"))
        if index == 0:
            row._tr.get_or_add_trPr().append(xml("tblHeader"))
        for cell, width, value in zip(row.cells, widths, text):
            cell.width = width
            if index == 0 or index % 2 == 0:
                cell._tc.get_or_add_tcPr().append(xml("shd", fill="1D3B55" if index == 0 else "F1F6FA"))
            paragraph = cell.paragraphs[0]
            paragraph.style = "Nexus Table"
            paragraph.paragraph_format.keep_with_next = index == 0
            run = add_cell_text(paragraph, value, preserve_ids)
            if index == 0:
                run.bold = True
                run.font.color.rgb = RGBColor.from_string("FFFFFF")
    doc.add_paragraph(style="Nexus Gap")


def add_picture(doc, block, label, number):
    paragraph = doc.add_paragraph(style="Nexus Picture")
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.keep_with_next = True
    with Image.open(block["png"]) as image:
        width, height = image.size
    shape = paragraph.add_run().add_picture(block["png"], width=min(Mm(168), int(Mm(block["heightMm"]) * width / height)))
    shape._inline.docPr.set("descr", block["caption"])
    caption = doc.add_paragraph(f"{label} {number}. {block['caption']}", style="Nexus Caption")
    caption.alignment = WD_ALIGN_PARAGRAPH.CENTER


def build_word(value, badge, locale, target):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.left_margin = sec.right_margin = Mm(21)
    sec.top_margin, sec.bottom_margin = Mm(20), Mm(19)
    sec.footer_distance = Mm(7)
    props = doc.core_properties
    props.title = value["title"]
    props.subject = value["subtitle"]
    props.author = "Nexus Academy"
    props.last_modified_by = "Nexus Academy"
    props.created = props.modified = datetime(2026, 12, 1, tzinfo=timezone.utc)
    props.language = "ru-RU" if locale == "ru" else "en-US"
    props.version = "1.0"

    normal = style(doc, "Normal", 11, "1C2937", after=8)
    normal.element.get_or_add_rPr().append(xml("lang", val=props.language))
    style(doc, "Title", 24, "132D44", after=7, bold=True)
    style(doc, "Heading 1", 18, "132D44", after=10, bold=True)
    style(doc, "Nexus Label", 9, "22665E", after=8, bold=True)
    style(doc, "Nexus Subtitle", 11, "455B70", after=16)
    style(doc, "Nexus Table", 9.5, "1C2937")
    style(doc, "Nexus Caption", 9, "435A6C", after=8)
    style(doc, "Nexus Picture", 9, "1C2937", before=4, after=4)
    style(doc, "Nexus Gap", 4, "1C2937")
    style(doc, "Nexus Footer", 9, "435A6C")
    footer = sec.footer.paragraphs[0]
    footer.style = "Nexus Footer"
    footer.paragraph_format.tab_stops.add_tab_stop(Mm(168), WD_TAB_ALIGNMENT.RIGHT)
    footer.add_run("Nexus Academy\t")
    footer.add_run()._r.append(xml("fldChar", fldCharType="begin"))
    instruction = xml("instrText")
    instruction.text = "PAGE"
    footer.add_run()._r.append(instruction)
    footer.add_run()._r.append(xml("fldChar", fldCharType="end"))

    cover = len(value["pages"]) >= 4
    doc.add_paragraph(badge, style="Nexus Label")
    doc.add_paragraph(value["title"], style="Title")
    doc.add_paragraph(value["subtitle"], style="Nexus Subtitle")
    if cover:
        doc.add_heading("Содержание" if locale == "ru" else "Contents", level=1)
        for index, page in enumerate(value["pages"], 1):
            paragraph = doc.add_paragraph(f"{index}. {page['title']}\t{index + 1}")
            paragraph.paragraph_format.tab_stops.add_tab_stop(Mm(168), WD_TAB_ALIGNMENT.RIGHT)

    figure_number = 0
    for index, page in enumerate(value["pages"], 1):
        title = doc.add_heading(f"{index}. {page['title']}", level=1)
        title.paragraph_format.page_break_before = cover or index > 1
        for block in page["blocks"]:
            if block["type"] == "p":
                doc.add_paragraph(block["text"])
            elif block["type"] == "table":
                add_table(doc, block["headers"], block["rows"], block["widths"], value.get("preserveIds", False))
            else:
                figure_number += 1
                add_picture(doc, block, "Рисунок" if locale == "ru" else "Figure", figure_number)
    doc.save(target)


BRIEFS = ["workshop-case", "workshop-structure-case", "workshop-interface-case",
          "workshop-state-case", "workshop-quality-case", "workshop-defense-case"]
STEMS = ["portfolio", "structure-lab", "interface-lab", "data-lab", "quality-lab", "defense-lab"]
CONTRACTS = [[], [], ["workshop-interface.openapi.json", "workshop-m3-model.mjs"],
             ["workshop-m4-schema.sql", "workshop-m4-model.mjs"], ["workshop-m5-model.mjs"],
             ["workshop-interface.openapi.json", "workshop-m4-schema.sql", "workshop-m6-review.mjs",
              "workshop-m3-model.mjs", "workshop-m4-model.mjs", "workshop-m5-model.mjs",
              "workshop-traceability.json", "workshop-defense-evidence.json"]]
STARTER_DIAGRAMS = ["flowchart LR\n    actor[Actor] --> system[System]\n", "flowchart LR\n    componentA[Component A] --> componentB[Component B]\n",
                    "sequenceDiagram\n    participant C as Client\n    participant S as Service\n    C->>S: Request\n",
                    "erDiagram\n    ENTITY_A ||--o{ ENTITY_B : relates\n", "flowchart LR\n    subgraph boundary [Boundary]\n        service[Service]\n    end\n",
                    "flowchart LR\n    requirement[Requirement] --> evidence[Evidence]\n"]


def make_zip(file, entries):
    manifest = {name: hashlib.sha256(data).hexdigest() for name, data in sorted(entries.items())}
    with ZipFile(file, "w") as archive:
        for name, data in sorted({**entries, "SHA256.json": (json.dumps(manifest, indent=2) + "\n").encode()}.items()):
            archive.writestr(ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0)), data, compress_type=ZIP_DEFLATED)


def quality_lab_starter(store):
    # Only the downloadable M4 starter receives these synthetic behavior changes.
    replacements = (
        ("def lookup(connection, number):\n",
         'def lookup(connection, number):\n    number = number.rstrip("0")\n'),
        ('existing["description"]) != (equipment, description)',
         'existing["description"].rstrip()) != (equipment, description.rstrip())'),
        ('    return {"observation": outcome, "dispatchStatus": job["status"]}',
         '    previous_refusal = connection.execute(\n'
         '        "SELECT 1 FROM dispatch_observation WHERE request_id = ? AND outcome = ?",\n'
         '        (number, "REJECTED_BEFORE_ACCEPTANCE"),\n'
         '    ).fetchone()\n'
         '    reported = "REJECTED_BEFORE_ACCEPTANCE" if outcome == "UNKNOWN" and previous_refusal else outcome\n'
         '    return {"observation": reported, "dispatchStatus": job["status"]}'),
    )
    text = store.decode()
    for original, changed in replacements:
        if text.count(original) != 1:
            raise ValueError("The accepted M3 source no longer matches the M4 starter")
        text = text.replace(original, changed)
    return text.encode()


def release_lab_files(root):
    from runpy import run_path

    project = "examples/nexus-service-desk/"
    materials = root / "documentation" / "m5-release"
    builder = materials / "build_releases.py"
    definitions = run_path(str(builder))
    inputs = {name: ((materials if name == "release_cli.py" else root / "artifacts") / name).read_bytes()
              for name in definitions["PAYLOAD"]}
    packages = definitions["build_set"](inputs)
    return {
        **{project + "source/" + name: data for name, data in inputs.items()},
        **{project + "packages/" + name: data for name, data in packages.items()},
        project + "build_releases.py": builder.read_bytes(),
        project + "release_lab.py": (materials / "release_lab.py").read_bytes(),
        project + "checks/test_release_lab.py": (materials / "test_release_lab.py").read_bytes(),
    }


def capstone_appendices(root, locale, *, worked):
    """Copy existing course artifacts and retain a path to their source."""
    architecture = (
        "artifacts/workshop-interface.openapi.json", "artifacts/workshop-traceability.json",
        f"preview/documents/m1.{locale}-example.pdf", f"preview/documents/m3.{locale}-example.pdf",
    )
    design = (
        "artifacts/workshop-data-model.sql", "artifacts/workshop-data-fixture.sql",
        f"documentation/bpmn/as-is-workflow.{locale}.2.bpmn",
        f"documentation/bpmn/to-be-process.{locale}.2.bpmn",
        f"preview/documents/m3-tz.{locale}-example.pdf", f"preview/documents/m3-srs.{locale}-example.pdf",
        f"preview/prototype/service-desk.{locale}.html",
    )
    foundations = (
        f"artifacts/delivery-board.{locale}.json",
        "artifacts/delivery-tools/check_board.py", "artifacts/delivery-tools/test_board.py",
    )
    if locale == "ru":
        foundations += ("artifacts/delivery-board.en.json",)
    if worked:
        foundations += (
            f"preview/documents/m3.{locale}-example.pdf", f"preview/documents/m4.{locale}-example.pdf",
            f"preview/documents/m4.{locale}-starter.zip", f"preview/documents/m5.{locale}-example.pdf",
        )
    files = {}
    origins = {}
    for course, paths in (("is-architecture", architecture), ("is-design-methods", design), ("se-foundations", foundations)):
        for name in paths:
            target = f"appendices/{course}/{name}"
            files[target] = (root.parent / course / name).read_bytes()
            origins[target] = f"courses/{course}/{name}"
    files["appendices/INDEX.json"] = (json.dumps(origins, sort_keys=True, indent=2) + "\n").encode()
    return files


def capstone_lab_starter(root):
    kit = root / "documentation" / "m6-kit"
    files = release_lab_files(root)
    for entry in ("pack_project.py", "PACKAGING.md"):
        files[f"variants/{entry}"] = (kit / "shared" / entry).read_bytes()
    for name in ("service-desk", "booking", "education"):
        variant = kit / "variants" / name
        paths = ("capstone_report.py", "test_contract.py") if name == "service-desk" else ("app.py",)
        for path in (*paths, "fixtures/cases.json"):
            files[f"variants/{name}/{path}"] = (variant / path).read_bytes()
        if name != "service-desk":
            for shared in ("starter_app.py", "test_contract.py"):
                files[f"variants/{name}/{shared}"] = (kit / "shared" / shared).read_bytes()
    return files


def capstone_lab_example(root):
    source = root / "documentation" / "m6-kit" / "reference"
    project = "examples/nexus-service-desk/"
    return {
        project + "capstone_report.py": (source / "capstone_report.py").read_bytes(),
        project + "capstone_checks/test_capstone_report.py": (source / "test_capstone_report.py").read_bytes(),
        project + "capture_demo.py": (source / "capture_demo.py").read_bytes(),
        "evidence/demo.json": (source / "demo.json").read_bytes(),
    }


def correct_release_pdf_outline(file, document, locale):
    """Keep Chromium's tagged pages and destinations while fixing their labels."""
    from io import BytesIO
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import NameObject, TextStringObject

    raw = file.read_bytes()
    reader = PdfReader(BytesIO(raw))
    main, children = reader.outline
    expected = ["Содержание" if locale == "ru" else "Contents"]
    expected.extend(f"{index}. {page['title']}" for index, page in enumerate(document["pages"], 1))
    pages = [0, *range(1, len(expected))]
    if [reader.get_destination_page_number(mark) for mark in children] != pages:
        raise ValueError("The release dossier outline does not match its page layout")
    writer = PdfWriter(BytesIO(raw), incremental=True)
    parent = writer.root_object["/Outlines"]["/First"]
    title = NameObject("/Title")
    parent[title] = TextStringObject(document["title"])
    child = parent["/First"]
    for index, label in enumerate(expected):
        child[title] = TextStringObject(label)
        if index < len(expected) - 1:
            child = child["/Next"]
    with BytesIO() as output:
        writer.write(output)
        file.write_bytes(output.getvalue())


def main(record_path, root, out):
    meta = json.loads(record_path.read_text(encoding="utf-8"))
    locale, name = meta["locale"], meta["name"]
    module_index = int(name[1]) - 1
    for record in meta["records"]:
        build_word(record["document"], record["badge"], locale, out / f"{name}-{record['kind']}.docx")
    if name.startswith(("m3-tz.", "m3-srs.")):
        return
    design_methods = root.name == "is-design-methods"
    foundations = root.name == "se-foundations"
    delivery_module = foundations and module_index == 1
    implementation_module = foundations and module_index == 2
    quality_module = foundations and module_index == 3
    release_module = foundations and module_index == 4
    foundation_capstone = foundations and module_index == 5
    if release_module or foundation_capstone:
        example_pdf = next(record["document"] for record in meta["records"] if record["kind"] == "example")
        correct_release_pdf_outline(out / f"{name}-example.pdf", example_pdf, locale)
    specification_module = design_methods and module_index == 2
    modeling_module = design_methods and module_index == 3
    prototype_module = design_methods and module_index == 4
    capstone_module = design_methods and module_index == 5
    artifact_dir = root / "artifacts"
    process_module = design_methods and module_index == 1
    brief_stem, stem, diagram_stem = {
        1: ("workshop-process-case", "process-lab", "m2-diagram-template"),
        2: ("workshop-specification-case", "specification-lab", "m3-diagram-template"),
        3: ("workshop-data-model-case", "model-lab", "m4-diagram-template"),
        4: ("workshop-prototype-case", "prototype-lab", "m5-diagram-template"),
        5: ("workshop-capstone-case", "capstone-lab", "m6-diagram-template"),
    }.get(module_index, (BRIEFS[module_index], STEMS[module_index], "diagram-template")) if design_methods else (
        ("workshop-capstone-case", "capstone-lab", "m6-diagram-template") if foundation_capstone else
        ("workshop-release-case", "release-lab", "m5-diagram-template") if release_module else
        ("workshop-quality-case", "quality-lab", "m4-diagram-template") if quality_module else
        ("workshop-implementation-case", "implementation-lab", "m3-diagram-template") if implementation_module else
        ("workshop-delivery-case", "delivery-lab", "m2-diagram-template") if delivery_module else
        ("workshop-lifecycle-case", "lifecycle-lab", "diagram-template") if foundations else
        (BRIEFS[module_index], STEMS[module_index], "diagram-template")
    )
    brief = f"{brief_stem}.{locale}.md"
    diagram_template = root / "documentation" / f"{diagram_stem}.{locale}.mmd"
    diagram = diagram_template.read_bytes() if diagram_template.is_file() else STARTER_DIAGRAMS[module_index].encode()
    starter = {brief: (root / brief).read_bytes(),
               f"{stem}-template.{locale}.md": (artifact_dir / f"{stem}-template.{locale}.md").read_bytes(),
               "diagram-template.mmd": diagram}
    if specification_module or modeling_module or prototype_module or capstone_module:
        template_file = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template_file}"] = starter.pop(template_file)
        case_stems = ["workshop-case", "workshop-process-case"]
        if modeling_module or prototype_module or capstone_module:
            case_stems.append("workshop-specification-case")
        if prototype_module or capstone_module:
            case_stems.append("workshop-data-model-case")
        if capstone_module:
            case_stems.append("workshop-prototype-case")
        for case_stem in case_stems:
            file = f"{case_stem}.{locale}.md"
            starter[file] = (root / file).read_bytes()
    if specification_module:
        for part in ("tz", "srs"):
            file = f"m3-{part}.{locale}-template.docx"
            starter[f"templates/{file}"] = (out / file).read_bytes()
    elif modeling_module:
        file = "workshop-flat-model.sql"
        starter[f"sql/{file}"] = (artifact_dir / file).read_bytes()
    elif module_index == 2 and not implementation_module:
        starter["workshop-interface.openapi.json"] = (artifact_dir / "workshop-interface.openapi.json").read_bytes()
    if capstone_module:
        variants = f"capstone-variants.{locale}.md"
        variant_text = (artifact_dir / variants).read_text(encoding="utf-8")
        variant_text = re.sub(r"\[([^\]]+)\]\(capstone-variants-review\.[a-z]{2}\.md\)",
                              r"\1", variant_text)
        note = ("Материал для сверки доступен в Академии и отдельном архиве инженерных исходников."
                if locale == "ru" else "The review guide is available in the Academy and in the engineering sources archive.")
        starter[f"artifacts/{variants}"] = (variant_text + "\n" + note + "\n").encode()
        starter[f"templates/{name}-template.docx"] = (out / f"{name}-template.docx").read_bytes()
        starter[f"defense/project-defense.{locale}-template.pptx"] = (out / f"{name}-defense-template.pptx").read_bytes()
    if foundations:
        intake = artifact_dir / "intake"
        for file in ("README.md", "main.py", "test_intake.py", "fixtures/valid.json", "fixtures/invalid-description.json"):
            starter[f"artifacts/intake/{file}"] = (intake / file).read_bytes()
        starter[f"templates/{name}-template.docx"] = (out / f"{name}-template.docx").read_bytes()
    if delivery_module:
        template_file = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template_file}"] = starter.pop(template_file)
        for language in ("ru", "en"):
            board = f"delivery-board.{language}.json"
            starter[f"artifacts/{board}"] = (artifact_dir / board).read_bytes()
        for file in ("README.md", "check_board.py", "test_board.py"):
            starter[f"artifacts/delivery-tools/{file}"] = (artifact_dir / "delivery-tools" / file).read_bytes()
        for matrix in meta["matrices"]:
            file = f"{name}-{matrix}-template.csv"
            starter[f"tables/{file}"] = (out / file).read_bytes()
    if implementation_module or quality_module:
        service = "artifacts/service_desk/"
        service_files = (
            "README.md", "__main__.py", "store.py", "examples/valid.json", "tests/test_file_storage.py",
            "data/workshop-data-model.sql", "data/workshop-data-fixture.sql",
        )
        archive_sources = {service + file: (root / (service + file)).read_bytes() for file in service_files}
    if implementation_module:
        template_file = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template_file}"] = starter.pop(template_file)
        design = root.parent / "is-design-methods"
        for file in ("workshop-data-model.sql", "workshop-data-fixture.sql"):
            assert archive_sources[service + "data/" + file] == (design / "artifacts" / file).read_bytes()
        contract = "artifacts/service-desk-contract.openapi.json"
        authoritative = root.parent / "is-architecture" / "artifacts" / "workshop-interface.openapi.json"
        starter[contract] = (root / contract).read_bytes()
        assert starter[contract] == authoritative.read_bytes()
        for part in ("tz", "srs"):
            file = f"m3-{part}.{locale}-example.pdf"
            starter[f"contracts/{file}"] = (design / "preview" / "documents" / file).read_bytes()
        for suffix in (".day.svg", ".2.day.svg"):
            file = f"logical-data-model.{locale}{suffix}"
            starter[f"contracts/{file}"] = (design / "preview" / "diagrams" / file).read_bytes()
        for matrix in meta["matrices"]:
            file = f"{name}-{matrix}-template.csv"
            starter[f"tables/{file}"] = (out / file).read_bytes()
        starter.update(archive_sources)
        full_store = archive_sources[service + "store.py"].decode()
        start = full_store.index("def register(")
        end = full_store.index("\n\ndef lookup(", start)
        scaffold = (root / "documentation" / "m3-register-starter.py").read_text(encoding="utf-8").rstrip()
        starter[service + "store.py"] = (full_store[:start] + scaffold + full_store[end:]).encode()
        starter["README.md"] = (
            "# Учебная заготовка / Teaching starter\n\n"
            "Откройте условие М3 и заполните register в artifacts/service_desk/store.py. "
            "Проверки до реализации покажут отсутствие результата регистрации.\n\n"
            "Read the M3 brief, then implement register in artifacts/service_desk/store.py. "
            "Some checks fail until registration is implemented.\n\n"
            "From artifacts: python -B -m unittest discover -s service_desk/tests -v\n"
        ).encode()
    if quality_module:
        project = "examples/nexus-service-desk/"
        quality_sources = {project + "service_desk/" + file: archive_sources[service + file] for file in service_files}
        for file, data in starter.items():
            if file.startswith("artifacts/intake/"):
                quality_sources[project + file.removeprefix("artifacts/")] = data
        store_key = project + "service_desk/store.py"
        starter.update(quality_sources)
        starter[store_key] = quality_lab_starter(quality_sources[store_key])
        check = "quality_checks/test_quality.py"
        starter[project + check] = (artifact_dir / check).read_bytes()
        template = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template}"] = starter.pop(template)
        for matrix in meta["matrices"]:
            file = f"{name}-{matrix}-template.csv"
            starter[f"tables/{file}"] = (out / file).read_bytes()
        commands = ("\n\n`python -m unittest discover -s quality_checks -v`\n\n"
                    "`python -m unittest discover -s service_desk/tests -v`\n")
        folder = "`examples/nexus-service-desk/`"
        starter_note = (
            f"# Заготовка М4\n\nОткройте условие лабораторной работы. Из папки {folder} выполните команды проверок. "
            "Три проверки М4 сначала обнаружат учебные дефекты."
            if locale == "ru" else
            f"# M4 starter\n\nRead the lab brief. Run the checks from {folder}. "
            "The three M4 checks initially detect the teaching defects."
        )
        repaired_note = (
            f"# Исправленная редакция М4\n\nИз папки {folder} выполните те же команды проверок."
            if locale == "ru" else
            f"# Repaired M4 edition\n\nRun the same checks from {folder}."
        )
        starter["README.md"] = (starter_note + commands).encode()
    if release_module:
        template = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template}"] = starter.pop(template)
        starter.update(release_lab_files(root))
        for matrix in meta["matrices"]:
            file = f"{name}-{matrix}-template.csv"
            starter[f"tables/{file}"] = (out / file).read_bytes()
    if foundation_capstone:
        template = f"{stem}-template.{locale}.md"
        starter[f"artifacts/{template}"] = starter.pop(template)
        variants = f"capstone-variants.{locale}.md"
        starter[f"artifacts/{variants}"] = (artifact_dir / variants).read_bytes()
        starter.update(capstone_lab_starter(root))
        starter.update(capstone_appendices(root, locale, worked=False))
        starter[f"defense/project-defense.{locale}-template.pptx"] = (out / f"{name}-defense-template.pptx").read_bytes()
        for matrix in meta["matrices"]:
            file = f"{name}-{matrix}-template.csv"
            starter[f"tables/{file}"] = (out / file).read_bytes()
    make_zip(out / f"{name}-starter.zip", starter)

    sources = dict(starter)
    if implementation_module:
        sources.pop("README.md")
        sources.update(archive_sources)
    if quality_module:
        sources.update(quality_sources)
        sources["README.md"] = (repaired_note + commands).encode()
    if foundation_capstone:
        sources.update(capstone_lab_example(root))
        sources.update(capstone_appendices(root, locale, worked=True))
        sources[f"defense/capstone-defense.{locale}.json"] = (
            root / "documentation" / f"capstone-defense.{locale}.json").read_bytes()
        for extension in ("pptx", "pdf"):
            sources[f"defense/project-defense.{locale}.{extension}"] = (
                out / f"{name}-defense.{extension}").read_bytes()
    canonical = Path(meta["source"])
    sources[canonical.name] = (root / canonical).read_bytes()
    example = f"{stem}-example.{locale}.md"
    example_bytes = (artifact_dir / example).read_bytes()
    if modeling_module:
        # Keep the relative Markdown link usable inside the archive.
        example_bytes = example_bytes.replace(b"](workshop-data-model.sql)", b"](../sql/workshop-data-model.sql)")
    if (specification_module or modeling_module or prototype_module or capstone_module
            or delivery_module or implementation_module or quality_module or release_module or foundation_capstone):
        example = f"artifacts/{example}"
    sources[example] = example_bytes
    if specification_module:
        for part in ("tz", "srs"):
            file = f"m3-{part}.{locale}.json"
            sources[f"documentation/{file}"] = (root / "documentation" / file).read_bytes()
    elif modeling_module:
        for file in ("workshop-data-model.sql", "workshop-data-fixture.sql"):
            sources[f"sql/{file}"] = (artifact_dir / file).read_bytes()
        file = "workshop-data-checks.py"
        sources[f"sql/{file}"] = (root / "documentation" / file).read_bytes()
    elif prototype_module:
        standalone = f"service-desk.{locale}.html"
        sources[f"prototype/{standalone}"] = (root / "preview" / "prototype" / standalone).read_bytes()
        prototype_sources = root / "documentation" / "m5-prototype"
        for file in ("screen.html", "screen.css", "screen.js", f"copy.{locale}.json"):
            sources[f"prototype/source/{file}"] = (prototype_sources / file).read_bytes()
        sources["prototype/source/build.mjs"] = Path(__file__).with_name("build-engineering-prototype.mjs").read_bytes()
        usage = ("Откройте автономный HTML в браузере. Для пересборки из исходников в папке source выполните"
                 if locale == "ru" else "Open the standalone HTML in a browser. To rebuild from the sources, run this command in the source folder")
        sources["prototype/README.md"] = f"# Nexus Service Desk\n\n{usage} `node build.mjs --standalone {locale}`.\n".encode()
    elif capstone_module:
        sources[f"artifacts/{variants}"] = (artifact_dir / variants).read_bytes()
        review = f"capstone-variants-review.{locale}.md"
        sources[f"artifacts/{review}"] = (artifact_dir / review).read_bytes()
        for number in range(1, 6):
            edition = f"m{number}.{locale}"
            for kind in ("example.docx", "example.pdf", "sources.zip"):
                file = f"{edition}-{kind}"
                sources[f"appendices/m{number}/{file}"] = (out / file).read_bytes()
        for part in ("tz", "srs"):
            for kind in ("example.docx", "example.pdf"):
                file = f"m3-{part}.{locale}-{kind}"
                sources[f"appendices/m3/{file}"] = (out / file).read_bytes()
        for previous in ("specification", "model", "prototype"):
            previous_example = f"{previous}-lab-example.{locale}.md"
            sources[f"artifacts/{previous_example}"] = (artifact_dir / previous_example).read_bytes()
        for file in ("workshop-data-model.sql", "workshop-data-fixture.sql", "workshop-flat-model.sql"):
            sources[f"artifacts/{file}"] = (artifact_dir / file).read_bytes()
        sources["scripts/workshop-data-checks.py"] = (root / "documentation" / "workshop-data-checks.py").read_bytes()
        sources[f"prototype/service-desk.{locale}.html"] = (
            root / "preview" / "prototype" / f"service-desk.{locale}.html").read_bytes()
        sources[f"defense/capstone-defense.{locale}.json"] = (
            root / "documentation" / f"capstone-defense.{locale}.json").read_bytes()
        for extension in ("pptx", "pdf"):
            sources[f"defense/project-defense.{locale}.{extension}"] = (
                out / f"{name}-defense.{extension}").read_bytes()
    elif not (implementation_module or quality_module or release_module or foundation_capstone):
        for file in CONTRACTS[module_index]:
            sources[f"contracts/{file}"] = (artifact_dir / file).read_bytes()
    for matrix in meta["matrices"]:
        file = f"{name}-{matrix}.csv"
        sources[f"tables/{file}"] = (out / file).read_bytes()
    if process_module:
        diagrams = root / "documentation" / "bpmn"
        for diagram in sorted(diagrams.glob(f"*.{locale}.bpmn")):
            sources[f"diagrams/{diagram.name}"] = diagram.read_bytes()
    for diagram in meta["figures"]:
        key = "diagrams/" + diagram["id"]
        if diagram["format"] != "svg":
            sources[key + "." + diagram["format"]] = (diagram["model"].rstrip() + "\n").encode()
        sources[key + ".svg"] = (root / diagram["file"]).read_bytes()
    make_zip(out / f"{name}-sources.zip", sources)


if __name__ == "__main__":
    main(*(Path(argument) for argument in sys.argv[1:]))
