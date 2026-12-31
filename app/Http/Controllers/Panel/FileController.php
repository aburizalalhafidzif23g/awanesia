<?php

namespace App\Http\Controllers\Panel;

use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class FileController extends PanelController
{
    private const NAME_RULE = ['required', 'string', 'max:120', 'not_regex:/[\/\\\\]|^\.\.?$/'];

    public function index(Request $request, Service $service): Response
    {
        $path = trim((string) $request->query('path', 'public_html'), '/');

        return $this->page('Files', $service, [
            'path' => $path,
            'items' => $this->driver($service)->listFiles($service, $path),
            'usage' => $this->driver($service)->usage($service),
        ]);
    }

    public function read(Request $request, Service $service): JsonResponse
    {
        $path = $request->validate(['path' => ['required', 'string', 'max:500']])['path'];

        return response()->json(['path' => $path, 'contents' => $this->driver($service)->readFile($service, $path)]);
    }

    public function save(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate(['path' => ['required', 'string', 'max:500'], 'contents' => ['nullable', 'string', 'max:1048576']]);
        $this->driver($service)->writeFile($service, $data['path'], $data['contents'] ?? '');

        return back()->with('success', 'File disimpan.');
    }

    public function folder(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate(['path' => ['nullable', 'string', 'max:500'], 'name' => self::NAME_RULE]);
        $this->driver($service)->makeDirectory($service, trim(($data['path'] ?? '').'/'.$data['name'], '/'));

        return back()->with('success', 'Folder dibuat.');
    }

    public function upload(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate(['path' => ['nullable', 'string', 'max:500'], 'files' => ['required', 'array', 'max:20'], 'files.*' => ['file', 'max:20480']]);
        foreach ($request->file('files') as $file) {
            $name = basename(str_replace('\\', '/', $file->getClientOriginalName()));
            $this->driver($service)->writeFile($service, trim(($data['path'] ?? '').'/'.$name, '/'), $file->get());
        }

        return back()->with('success', count($data['files']).' file diunggah.');
    }

    public function rename(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate(['path' => ['nullable', 'string', 'max:500'], 'from' => self::NAME_RULE, 'to' => self::NAME_RULE]);
        $dir = trim($data['path'] ?? '', '/');
        $this->driver($service)->renamePath($service, ltrim("{$dir}/{$data['from']}", '/'), ltrim("{$dir}/{$data['to']}", '/'));

        return back()->with('success', 'Nama diganti.');
    }

    public function compress(Request $request, Service $service): RedirectResponse
    {
        $path = $request->validate(['path' => ['required', 'string', 'max:500']])['path'];
        $this->driver($service)->compressPath($service, $path);

        return back()->with('success', basename($path).'.zip dibuat.');
    }

    public function extract(Request $request, Service $service): RedirectResponse
    {
        $path = $request->validate(['path' => ['required', 'string', 'max:500', 'regex:/\.zip$/i']])['path'];
        $this->driver($service)->extractArchive($service, $path);

        return back()->with('success', basename($path).' diekstrak.');
    }

    public function destroy(Request $request, Service $service): RedirectResponse
    {
        $data = $request->validate(['path' => ['required', 'string', 'max:500']]);
        $this->driver($service)->deletePath($service, $data['path']);

        return back()->with('success', 'Dihapus.');
    }
}
