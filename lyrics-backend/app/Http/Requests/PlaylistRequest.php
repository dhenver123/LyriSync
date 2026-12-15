<?php

namespace App\Http\Requests;

use App\Models\Playlist;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class PlaylistRequest extends FormRequest
{
    public function authorize(): bool
    {
        $playlist = $this->route('playlist');

        if ($playlist instanceof Playlist) {
            return $this->user()?->can('update', $playlist) ?? false;
        }

        return $this->user()?->can('create', Playlist::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => [
                $this->isMethod('POST') ? 'required' : 'sometimes',
                'string',
                'max:100',
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (
                in_array($this->method(), ['PUT', 'PATCH'], true)
                && ! array_key_exists('name', $this->all())
                && ! array_key_exists('description', $this->all())
            ) {
                $validator->errors()->add('playlist', 'Provide a name or description to update.');
            }
        });
    }
}
