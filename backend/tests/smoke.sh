#!/usr/bin/env bash
# End-to-end smoke test against a running API. Usage: tests/smoke.sh [base_url]
B=${1:-http://localhost:4000}; PASS=0; FAIL=0
ok(){ if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "ok   $1"; else FAIL=$((FAIL+1)); echo "FAIL $1 (got '$2', want '$3')"; fi; }
j(){ node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const o=JSON.parse(d);console.log(eval('o'+process.argv[1]))}catch(e){console.log('ERR')}})" "$1"; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
H='Content-Type: application/json'

ok "products list" "$(curl -s $B/api/products | j .pagination.total)" 8
ok "featured product filter" "$(curl -s "$B/api/products?featured=true" | j .pagination.total)" 4
ok "category filter" "$(curl -s "$B/api/products?category=pure-honey" | j .pagination.total)" 3
ok "search" "$(curl -s "$B/api/products?search=butter" | j .pagination.total)" 4
ok "active banners" "$(curl -s $B/api/banners | j .length)" 3
ok "active campaign cards" "$(curl -s $B/api/campaigns | j .length)" 2
ok "approved reviews" "$(curl -s $B/api/reviews | j .length)" 4
ok "review submissions await approval" "$(curl -s -X POST -H "$H" -d '{"name":"Test Customer","email":"test@example.com","productSlug":"raw-wildflower-honey","rating":5,"body":"Smoke test review text."}' $B/api/reviews | j .status)" pending
ok "contact message accepted" "$(code -X POST -H "$H" -d '{"name":"Test Customer","email":"test@example.com","message":"Smoke test contact message."}' $B/api/contact)" 201
ok "sort price asc first is cheapest" "$(curl -s "$B/api/products?sort=price_asc" | j .items[0].slug)" grass-fed-organic-butter
ok "product detail variants" "$(curl -s $B/api/products/raw-wildflower-honey | j .variants.length)" 3
ok "unknown product 404" "$(code $B/api/products/nope)" 404
ok "admin requires auth" "$(code $B/api/admin/dashboard)" 401
ok "order notifications require admin auth" "$(code $B/api/admin/notifications)" 401
ok "bad login rejected" "$(code -X POST -H "$H" -d '{"email":"admin@punjabnaturalfoods.com","password":"wrong"}' $B/api/auth/login)" 401
TOKEN=$(curl -s -X POST -H "$H" -d '{"email":"admin@punjabnaturalfoods.com","password":"ChangeMe123!"}' $B/api/auth/login | j .token)
A="Authorization: Bearer $TOKEN"
ok "admin dashboard" "$(code -H "$A" $B/api/admin/dashboard)" 200
ok "admin banner management" "$(curl -s -H "$A" $B/api/admin/banners | j .length)" 5
ok "admin contact messages" "$(code -H "$A" $B/api/admin/messages)" 200
REVIEW=$(curl -s -H "$A" "$B/api/admin/reviews?status=pending" | j .items[0].id)
ok "review approve" "$(curl -s -X PATCH -H "$H" -H "$A" -d '{"status":"approved"}' $B/api/admin/reviews/$REVIEW/status | j .status)" approved
ok "review return to pending" "$(curl -s -X PATCH -H "$H" -H "$A" -d '{"status":"pending"}' $B/api/admin/reviews/$REVIEW/status | j .status)" pending

VID=$(curl -s $B/api/products/raw-wildflower-honey | j .variants[0].id)
BEFORE=$(curl -s -H "$A" "$B/api/admin/inventory?search=HON-WF-250" | j .items[0].quantity)
ok "promo valid" "$(curl -s -X POST -H "$H" -d '{"code":"honey10","subtotal":2000}' $B/api/promo/validate | j .discountAmount)" 200
ok "promo invalid" "$(code -X POST -H "$H" -d '{"code":"NOPE","subtotal":2000}' $B/api/promo/validate)" 400
ok "checkout validation" "$(code -X POST -H "$H" -d '{"fullName":"A"}' $B/api/orders)" 400
WV=$(curl -s $B/api/products/wild-forest-honey | j .variants[2].id)
ok "checkout out-of-stock variant rejected" "$(code -X POST -H "$H" -d "{\"fullName\":\"Test User\",\"phone\":\"03001234567\",\"address\":\"House 1 Street 2\",\"city\":\"Lahore\",\"items\":[{\"variantId\":$WV,\"quantity\":1}]}" $B/api/orders)" 409
ok "quantity above 50 per line rejected" "$(code -X POST -H "$H" -d "{\"fullName\":\"Test User\",\"phone\":\"03001234567\",\"address\":\"House 1 Street 2\",\"city\":\"Lahore\",\"items\":[{\"variantId\":$VID,\"quantity\":9999}]}" $B/api/orders)" 400
ORDER=$(curl -s -X POST -H "$H" -d "{\"fullName\":\"Test User\",\"phone\":\"0300-1234567\",\"address\":\"House 1 Street 2\",\"city\":\"Lahore\",\"discountCode\":\"HONEY10\",\"items\":[{\"variantId\":$VID,\"quantity\":2}]}" $B/api/orders)
ON=$(echo "$ORDER" | j .orderNumber)
ok "order created" "$(echo $ON | cut -c1-2)" O-
OID=$(curl -s -H "$A" "$B/api/admin/orders?search=$ON" | j .items[0].id)
EXPECTED_ON=$(printf 'O-%03d' "$OID")
ok "order ID matches database ID" "$ON" "$EXPECTED_ON"
NOTIFICATION_ID=$(curl -s -H "$A" $B/api/admin/notifications | j .notifications[0].id)
ok "new order notification delivered" "$(curl -s -H "$A" $B/api/admin/notifications | j .notifications[0].order_number)" "$ON"
ok "notification marked read" "$(curl -s -X PATCH -H "$H" -H "$A" -d '{}' $B/api/admin/notifications/$NOTIFICATION_ID/read | j .ok)" true
ok "order total (2200 -10%, free delivery)" "$(echo "$ORDER" | j .total)" 1980
AFTER=$(curl -s -H "$A" "$B/api/admin/inventory?search=HON-WF-250" | j .items[0].quantity)
ok "stock reduced by 2" "$((BEFORE-AFTER))" 2
ok "track ok" "$(curl -s -X POST -H "$H" -d "{\"orderNumber\":\"$ON\",\"phone\":\"03001234567\"}" $B/api/orders/track | j .status)" pending
ok "track wrong phone 404" "$(code -X POST -H "$H" -d "{\"orderNumber\":\"$ON\",\"phone\":\"03009999999\"}" $B/api/orders/track)" 404
ok "status -> confirmed" "$(curl -s -X PATCH -H "$H" -H "$A" -d '{"status":"confirmed"}' $B/api/admin/orders/$OID/status | j .status)" confirmed
ok "status -> cancelled" "$(curl -s -X PATCH -H "$H" -H "$A" -d '{"status":"cancelled"}' $B/api/admin/orders/$OID/status | j .status)" cancelled
RESTORED=$(curl -s -H "$A" "$B/api/admin/inventory?search=HON-WF-250" | j .items[0].quantity)
ok "cancel restores stock" "$RESTORED" "$BEFORE"
ok "cancelled order is terminal" "$(code -X PATCH -H "$H" -H "$A" -d '{"status":"shipped"}' $B/api/admin/orders/$OID/status)" 400
ok "stock adjust increase" "$(curl -s -X POST -H "$H" -H "$A" -d '{"mode":"increase","quantity":5,"note":"test"}' $B/api/admin/inventory/$VID/adjust | j .after)" $((BEFORE+5))
curl -s -o /dev/null -X POST -H "$H" -H "$A" -d "{\"mode\":\"set\",\"quantity\":$BEFORE}" $B/api/admin/inventory/$VID/adjust
ok "cannot decrease below zero" "$(code -X POST -H "$H" -H "$A" -d '{"mode":"decrease","quantity":99999}' $B/api/admin/inventory/$VID/adjust)" 400

# concurrency: 6 parallel orders for a variant with stock 5 -> exactly 5 succeed
CV=$(curl -s $B/api/products/cultured-farm-butter | j .variants[2].id)
curl -s -o /dev/null -X POST -H "$H" -H "$A" -d '{"mode":"set","quantity":5}' $B/api/admin/inventory/$CV/adjust
for i in 1 2 3 4 5 6; do code -X POST -H "$H" -d "{\"fullName\":\"Race $i\",\"phone\":\"0311000000$i\",\"address\":\"Race street $i here\",\"city\":\"Lahore\",\"items\":[{\"variantId\":$CV,\"quantity\":1}]}" $B/api/orders > /tmp/race$i & done; wait
ok "race: exactly 5 of 6 succeed" "$(cat /tmp/race* | grep -o 201 | wc -l | tr -d " ")" 5
ok "race: stock is 0, never negative" "$(curl -s -H "$A" "$B/api/admin/inventory?search=BUT-CF-1000" | j .items[0].quantity)" 0

# product CRUD
NEW=$(curl -s -X POST -H "$H" -H "$A" -d '{"categoryId":1,"name":"Test Honey","variants":[{"label":"250g Jar","weightGrams":250,"sku":"tst-1","price":500,"discountPrice":400,"quantity":3}]}' $B/api/admin/products)
PID=$(echo "$NEW" | j .id)
NVID=$(echo "$NEW" | j .variants[0].id)
ok "product created" "$(echo "$NEW" | j .slug)" test-honey
ok "new product visible publicly" "$(curl -s $B/api/products/test-honey | j .variants[0].discount_price)" 400
UPDATED=$(curl -s -X PUT -H "$H" -H "$A" -d "{\"categoryId\":1,\"name\":\"Test Honey\",\"slug\":\"test-honey-featured\",\"isFeatured\":true,\"saleEndsAt\":\"2099-12-31T23:59:59.000Z\",\"variants\":[{\"id\":$NVID,\"label\":\"250g Jar\",\"weightGrams\":250,\"sku\":\"TST-1\",\"price\":500,\"discountPrice\":400}]}" $B/api/admin/products/$PID)
ok "custom product slug saved" "$(echo "$UPDATED" | j .slug)" test-honey-featured
ok "featured flag saved" "$(echo "$UPDATED" | j .is_featured)" true
ok "sale expiry saved" "$(echo "$UPDATED" | j .sale_ends_at | cut -c1-10)" 2099-12-31
ok "invalid custom slug rejected" "$(code -X POST -H "$H" -H "$A" -d '{"categoryId":1,"name":"Bad Slug","slug":"Bad Slug","variants":[{"label":"x","weightGrams":1,"sku":"bad-slug","price":10}]}' $B/api/admin/products)" 400
curl -s -o /dev/null -X PATCH -H "$H" -H "$A" -d '{"isActive":false}' $B/api/admin/products/$PID/active
ok "deactivated product hidden (cache invalidated)" "$(code $B/api/products/test-honey-featured)" 404
ok "product deleted" "$(code -X DELETE -H "$A" $B/api/admin/products/$PID)" 204
ok "discount > price rejected" "$(code -X POST -H "$H" -H "$A" -d '{"categoryId":1,"name":"Bad","variants":[{"label":"x","weightGrams":1,"sku":"bad","price":10,"discountPrice":20}]}' $B/api/admin/products)" 400
ok "upload rejects non-image" "$(printf 'hello' > /tmp/x.txt; code -X POST -H "$A" -F 'file=@/tmp/x.txt;type=text/plain' $B/api/admin/uploads)" 400
ok "reports sales" "$(code -H "$A" "$B/api/admin/reports/sales?period=monthly")" 200
ok "reports inventory" "$(code -H "$A" $B/api/admin/reports/inventory)" 200
ok "newsletter" "$(code -X POST -H "$H" -d '{"email":"a@b.co"}' $B/api/newsletter)" 201
echo; echo "passed=$PASS failed=$FAIL"; [ $FAIL -eq 0 ]
