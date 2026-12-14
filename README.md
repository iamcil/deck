# Deck JSON Format

Deck accepts JSON pasted from your clipboard or uploaded as a `.json` file. Every card only needs a `front` and a `back`.

## Standard Deck Format (Recommended)

```json
{
  "name": "HTTP & Web Caching",
  "description": "Optional short summary of this deck.",
  "cards": [
    {
      "front": "What does Cache-Control: no-cache mean?",
      "back": "The response can be cached, but must be revalidated with the origin server before reuse."
    },
    {
      "front": "Which request header pairs with ETag?",
      "back": "If-None-Match"
    }
  ]
}
```

### Fields

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `name` | No | `string` | Deck title (defaults to `"Imported Deck"` if omitted) |
| `description` | No | `string` | Short deck summary |
| `cards` | Yes | `array` | List of flashcard objects |
| `cards[].front` | Yes | `string` | Question or prompt shown on the front of the card |
| `cards[].back` | Yes | `string` | Answer shown when the card is flipped |

> Inline code spans wrapped in backticks (like `` `If-None-Match` ``) render automatically in monospace.

---

## Simple Card Array

If you just want to paste a quick list of cards without a wrapper object, pass an array directly:

```json
[
  {
    "front": "What is the time complexity of binary search?",
    "back": "O(log n)"
  },
  {
    "front": "Which HTTP status code indicates a resource was created?",
    "back": "201 Created"
  }
]
```

Common field aliases like `question` / `answer`, `term` / `definition`, and `q` / `a` are also accepted automatically.
