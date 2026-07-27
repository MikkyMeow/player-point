# Database

`Project` owns an optional `Track` and one current `ShareLink`. `Track` owns ordered
`Section` records. UUID/CUID identifiers are internal; only share tokens appear in
public URLs. Deleting a project cascades through relational data. Replaced or
deleted audio objects are removed by application code.

