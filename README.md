# Afriledger, the public copy

Afriledger is the public record behind every work on [Frontrow](https://frontrow.art/afriledger). This repository keeps a copy of it for every day.

- `copies/{year}/{day}.jsonl` is one record on each line, oldest first.
- `copies/{year}/{day}.json` is the number of records, the SHA-256 of the copy and the last fingerprint of each work.
- `copies/{year}/{day}.jsonl.ots` is the time stamp. It shows that the copy existed on its day. Check it at [opentimestamps.org](https://opentimestamps.org). A new stamp takes some hours to finish.

## What a line holds

`record`, `work`, `title`, `artist`, `type`, `date`, `price_minor` and `currency` (only a price the artist declared for a sale outside Frontrow), `level` (who verified it), `hash` and `prev_hash`.

It never holds an owner's name, an email address, or the price of a sale through Frontrow.

## How to check it

1. Take two copies, an older one and a newer one. Every record in the older copy is in the newer one, with the same `hash`.
2. On each work, `prev_hash` equals the `hash` of the record before it.
3. Check the stamp of the copy.

You cannot work out each `hash` yourself, because it also covers details that stay private. The record page on Frontrow does that on every visit.

A work can leave the site. Its records then stop appearing in new copies, and stay in every earlier one.
