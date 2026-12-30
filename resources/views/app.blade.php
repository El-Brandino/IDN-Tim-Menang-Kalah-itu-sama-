<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="#080B12">
        <meta name="description" content="Learn a concept. Write real code. Solve the quest.">
        <title>QuestLine</title>
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    </head>
    <body>
        <div
            id="app"
            data-pyodide-enabled="{{ config('pyodide.enabled') ? '1' : '0' }}"
            data-pyodide-index-url="{{ config('pyodide.index_url') }}"
            data-pyodide-timeout="{{ config('pyodide.timeout_seconds') }}"
            data-pyodide-max-output="{{ config('pyodide.max_output_chars') }}"
        ></div>
    </body>
</html>
