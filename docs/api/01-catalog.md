# Catalogue

## `GET /api/catalog`

**Access** Public. Return `services[]` in display order. Each service has `id`, `name`, `summary`, `packages[]`, `extras[]`, `sampleImages[]` and `reviews[]`. Each package has `id`, `name`, `price` (VND), `durationMinutes`, `photoLimit` and `includedExtraIds[]`. Extras have `id`, `name`, `price`; images have `url` and `alt`; fictional reviews have `name`, `rating` (integer 1–5), `text` and `fictional`. Serve the referenced local illustrations from the built client

```http
GET /api/catalog
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"services":[{"id":"graduation","name":"Tốt nghiệp","summary":"Chụp ảnh tốt nghiệp cá nhân.","packages":[{"id":"graduation-premium","name":"Gói Tốt nghiệp Premium","price":1800000,"durationMinutes":120,"photoLimit":30,"includedExtraIds":["makeup"]}],"extras":[{"id":"makeup","name":"Trang điểm","price":150000},{"id":"costume","name":"Thuê trang phục","price":100000}],"sampleImages":[{"url":"/assets/graduation.svg","alt":"Minh họa Tốt nghiệp"}],"reviews":[{"name":"Khách demo","rating":5,"text":"Studio tư vấn rõ ràng.","fictional":true}]},{"id":"yearbook","name":"Kỷ yếu lớp","summary":"Gói chụp tập thể tính theo người.","packages":[{"id":"yearbook-basic","name":"Gói Kỷ yếu cơ bản","price":350000,"durationMinutes":120,"photoLimit":20,"includedExtraIds":[]}],"extras":[],"sampleImages":[{"url":"/assets/yearbook.svg","alt":"Minh họa Kỷ yếu lớp"}],"reviews":[{"name":"Khách demo","rating":5,"text":"Studio tư vấn rõ ràng.","fictional":true}]},{"id":"portrait","name":"Chân dung/CV","summary":"Chụp ảnh hồ sơ và chân dung.","packages":[{"id":"portrait-basic","name":"Gói Chân dung cơ bản","price":690000,"durationMinutes":60,"photoLimit":8,"includedExtraIds":[]}],"extras":[],"sampleImages":[{"url":"/assets/portrait.svg","alt":"Minh họa Chân dung/CV"}],"reviews":[{"name":"Khách demo","rating":5,"text":"Studio tư vấn rõ ràng.","fictional":true}]}]}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
