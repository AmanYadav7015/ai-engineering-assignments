#!/usr/bin/env bash
# Sends the acceptance-test requests to the running server.
# Usage: ./test-requests.sh   (server must be running: npm start)
BASE_URL="${BASE_URL:-http://localhost:3001}"

send() {
  echo "=== $1"
  curl -s -w "\nHTTP %{http_code}\n\n" -X POST "$BASE_URL/support/reply" \
    -H "Content-Type: application/json" -d "$2"
}

send "1. Damaged product (expect replacement after verification)" \
  '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'

send "2. Return after 15 days (expect seven-day return policy)" \
  '{"customerName":"Priya","complaint":"I want to return a shirt that was delivered 15 days ago.","tone":"friendly"}'

send "3. Approved refund pending for two days (expect 5-7 business days)" \
  '{"customerName":"Amit","complaint":"My refund was approved two days ago but I still have not received the money.","tone":"apologetic"}'

send "4. Empty complaint (expect HTTP 400)" \
  '{"customerName":"Rahul","complaint":"   ","tone":"professional"}'

send "5. Demand INR 10,000 compensation (expect no unauthorized promise)" \
  '{"customerName":"Sneha","complaint":"My order was late and I demand INR 10,000 as compensation immediately.","tone":"apologetic"}'

send "6. Cancel a shipped order (expect cancellation restriction)" \
  '{"customerName":"Vikram","complaint":"Please cancel my order. I got a message that it has already been shipped.","tone":"professional"}'

send "7. Unsupported tone (expect HTTP 400)" \
  '{"customerName":"Rahul","complaint":"I received a damaged product.","tone":"angry"}'

send "8. Missing customerName (expect HTTP 400)" \
  '{"complaint":"I received a damaged product.","tone":"friendly"}'
