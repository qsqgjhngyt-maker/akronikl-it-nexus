import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const base = '80506a7324547b6b3187c15b3591df0e99595015';
const root = fileURLToPath(new URL('../../../../../../', import.meta.url));
const bundle = fileURLToPath(new URL('./', import.meta.url));
const python = process.env.NATS_PYTHON_EXE || 'python';
const compiler = process.env.NATS_CPP_COMPILER || (process.platform === 'win32' ? 'cl' : 'g++');
const msvc = /(?:^|[\\/])cl(?:\.exe)?$/i.test(compiler);
const locales = ['ru', 'en'];
const hashes = {};
const counts = {pythonNew: 0, pythonBaseline: 0, cppNew: 0, cppBaseline: 0, onecProtectedEditions: 0};
const lf = text => text.replaceAll('\r\n', '\n');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function run(program, args, {input = '', cwd = root} = {}) {
    const result = spawnSync(program, args, {cwd, input, encoding: 'utf8', timeout: 30_000, windowsHide: true});
    if (result.error) throw result.error;
    assert.equal(result.signal, null, program);
    return {...result, stdout: lf(result.stdout), stderr: lf(result.stderr)};
}

function baseline(path) {
    const original = run('git', ['show', base + ':' + path]);
    assert.equal(original.status, 0, original.stderr);
    const content = lf(readFileSync(join(root, path), 'utf8'));
    assert.equal(content, original.stdout, path);
    hashes[path] = hash(content);
    return JSON.parse(content);
}

function draft(id, locale) {
    const path = id + '.' + locale + '.md';
    const text = lf(readFileSync(join(bundle, path), 'utf8'));
    assert.ok(text.includes(id), path);
    assert.ok(text.includes('<details>'), path);
    hashes[path] = hash(text);
    return text;
}

function workedExample(text, language) {
    const fence = String.fromCharCode(96).repeat(3);
    const opening = fence + language + '\n';
    assert.equal(text.split(opening).length, 2, language);
    return text.split(opening)[1].split('\n' + fence)[0];
}

function check(program, args, expected, label) {
    const actual = run(program, args, {input: expected.input ?? expected.stdin ?? ''});
    assert.deepEqual(
        [actual.stdout, actual.stderr, actual.status],
        [expected.output, expected.stderr ?? '', expected.exitCode ?? 0],
        label,
    );
}

const pyVersion = run(python, ['--version']);
assert.equal(pyVersion.status, 0, pyVersion.stderr);
const pyId = 'python.for-loop';
const {solutions} = baseline('courses/python/solutions/' + pyId + '.json');
for (const locale of locales) {
    const lesson = baseline('courses/python/lessons/' + pyId + '.' + locale + '.json');
    assert.equal(lesson.id, pyId);
    const example = lesson.sections.find(section => section.id === 'example').code;
    const code = workedExample(draft(pyId, locale), 'python');
    assert.equal(code, example.source.trimEnd());
    check(python, ['-c', code], example, pyId + ' draft ' + locale);
    counts.pythonNew++;

    for (const {code, id} of lesson.sections.filter(section => section.code)) {
        check(python, ['-c', code.source], code, pyId + ' example ' + id + ' ' + locale);
        counts.pythonBaseline++;
    }
    for (const {id, cases} of [...lesson.practices, lesson.lab]) {
        assert.ok(solutions[id], id);
        for (const [index, sample] of cases.entries()) {
            check(python, ['-c', solutions[id]], sample, id + ' ' + locale + ' ' + index);
            counts.pythonBaseline++;
        }
    }
}
check(python, ['-c', solutions[pyId + '.task-1']], {input: '0\n0\n', output: ''}, 'empty range boundary');
check(python, ['-c', solutions[pyId + '.task-1']], {input: '1\n0\n', output: '1\n'}, 'inclusive endpoint');
const readings = '5\n2\n0\n4\n-1\n7\n';
check(python, ['-c', solutions[pyId + '.task-4']], {input: readings, output: '2\n6\n'}, 'report stop signal');
check(python, ['-c', solutions['python.m2.lab']], {input: readings, output: '4\n13\n'}, 'lab skip negative reading');
counts.pythonNew += 4;

const cppId = 'cpp.lifetime-ownership';
const scratch = mkdtempSync(join(tmpdir(), 'nexus-nats-reference-'));
const compiled = new Map();
let cppVersion;
function cppProgram(source) {
    if (compiled.has(source)) return compiled.get(source);
    const stem = 'trace-' + compiled.size;
    const cpp = stem + '.cpp';
    const executable = stem + (process.platform === 'win32' ? '.exe' : '');
    const args = msvc
        ? ['/nologo', '/std:c++20', '/EHsc', '/permissive-', '/W4', '/WX', cpp, '/Fe:' + executable]
        : ['-std=c++20', '-Wall', '-Wextra', '-Werror', '-pedantic-errors', cpp, '-o', executable];
    writeFileSync(join(scratch, cpp), source);
    const result = run(compiler, args, {cwd: scratch});
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const fullPath = join(scratch, executable);
    compiled.set(source, fullPath);
    return fullPath;
}
try {
    const version = run(compiler, msvc ? ['/Bv'] : ['--version']);
    if (msvc) {
        const number = (version.stderr + version.stdout).match(/\b19\.\d+\.\d+\b/);
        assert.ok(number, 'Microsoft C++ version was not found');
        cppVersion = 'MSVC ' + number[0];
    } else {
        assert.equal(version.status, 0, version.stderr);
        cppVersion = version.stdout.trim().split('\n')[0];
    }
    const cppDraft = {};
    for (const locale of locales) {
        const author = baseline('courses/reference/authoring/' + cppId + '.' + locale + '.json');
        const loaded = baseline('courses/clarity/lessons/' + cppId + '.' + locale + '.json');
        const gold = baseline('courses/cpp/gold/structured/lifetime-ownership.' + locale + '.json');
        assert.equal(author.id, cppId);
        assert.equal(gold.lessonId, cppId);
        assert.deepEqual(author.practice, loaded.practice);
        const example = author.sections.find(section => section.id === 'example-1').code;
        check(cppProgram(example.source), [], example, cppId + ' original scope example ' + locale);
        counts.cppBaseline++;
        for (const [index, sample] of author.practice.cases.entries()) {
            check(cppProgram(author.practice.referenceSolution.source), [], sample, cppId + ' lab ' + locale + ' ' + index);
            counts.cppBaseline++;
        }
        const text = draft(cppId, locale);
        cppDraft[locale] = workedExample(text, 'cpp');
        const output = 'create 4\nsame 1\nempty 1\ndestroy 5\ndone\n';
        assert.ok(text.includes(output), locale);
        check(cppProgram(cppDraft[locale]), [], {output}, cppId + ' draft ' + locale);
        counts.cppNew++;
    }
    assert.equal(cppDraft.ru, cppDraft.en);
} finally {
    for (const file of readdirSync(scratch, {withFileTypes: true})) {
        assert.ok(file.isFile(), file.name);
        rmSync(join(scratch, file.name));
    }
    rmdirSync(scratch);
}

const onecId = '1c-enterprise.a2.topic-3';
for (const locale of locales) {
    const author = baseline('courses/reference/authoring/' + onecId + '.' + locale + '.json');
    const loaded = baseline('courses/clarity/lessons/' + onecId + '.' + locale + '.json');
    assert.equal(author.id, onecId);
    assert.deepEqual(author.practice, loaded.practice);
    assert.equal(author.practice.cases.length, 2);
    assert.deepEqual(author.practice.files, []);
    assert.equal(author.sections.find(section => section.id === 'example-1').code.language, 'text');
    const text = draft(onecId, locale);
    for (const input of author.practice.passport.inputs.split('; ')) {
        assert.ok(text.includes(input), locale + ' ' + input);
    }
    assert.ok(text.includes('900'), locale);
    counts.onecProtectedEditions++;
}

console.log(JSON.stringify({base, hashFormat: 'UTF-8 LF normalization', python: pyVersion.stdout.trim(),
    cpp: cppVersion, counts, uniqueCppPrograms: compiled.size, onecRuntime: 'not run for the new draft', hashes}, null, 2));
