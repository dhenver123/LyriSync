<?php

namespace Tests\Unit;

use App\Support\LrcParser;
use PHPUnit\Framework\TestCase;

class LrcParserTest extends TestCase
{
    public function test_it_parses_multiple_timestamps_ignores_metadata_and_sorts_lines(): void
    {
        $lyrics = <<<'LRC'
        [ti:Demo Track]
        [00:02.50][00:01.25] shared line

        [01:23.45] some line
        [ar:Demo Artist]
        [00:04.00]
        LRC;

        $this->assertSame([
            ['time' => 1.25, 'text' => 'shared line'],
            ['time' => 2.5, 'text' => 'shared line'],
            ['time' => 83.45, 'text' => 'some line'],
        ], (new LrcParser())->parse($lyrics));
    }

    public function test_it_returns_no_lines_for_empty_or_metadata_only_lyrics(): void
    {
        $parser = new LrcParser();

        $this->assertSame([], $parser->parse(null));
        $this->assertSame([], $parser->parse(" \n\n"));
        $this->assertSame([], $parser->parse("[ar:Demo Artist]\n[ti:Demo Track]"));
    }
}
