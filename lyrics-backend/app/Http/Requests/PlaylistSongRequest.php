<?php

namespace App\Http\Requests;

use App\Models\Playlist;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class PlaylistSongRequest extends FormRequest
{
    public function authorize(): bool
    {
        $playlist = $this->route('playlist');

        return $playlist instanceof Playlist
            && ($this->user()?->can('update', $playlist) ?? false);
    }

    public function rules(): array
    {
        return [
            'song_id' => ['required_without:lrclib_id', 'integer', 'min:1', 'exists:songs,id'],
            'lrclib_id' => ['required_without:song_id', 'integer', 'min:1'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->filled('song_id') && $this->filled('lrclib_id')) {
                $validator->errors()->add('song_id', 'Provide only one song identifier.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'song_id.required_without' => 'Provide either a song_id or an lrclib_id.',
            'lrclib_id.required_without' => 'Provide either a song_id or an lrclib_id.',
        ];
    }
}
