#!/usr/bin/env bash
set -euo pipefail

scan_paths=(
  "packages/product-core/src"
  "packages/product-core/tests"
)

for path in "${scan_paths[@]}"; do
  if [ ! -d "${path}" ]; then
    echo "Missing architecture scan path: ${path}" >&2
    exit 1
  fi
done

# Only quoted module specifiers count, so a module named "./export" or the word "export" in a
# test title is not mistaken for "expo".
specifier_pattern="(from|import|require)[[:space:]]*\(?[[:space:]]*['\"][^'\"]+['\"]"
forbidden_package='^(react-native|@react-native|@react-native-firebase|@react-native-async-storage|expo|@expo|firebase|@firebase|@apps-in-toss|react-native-google-mobile-ads)([/-]|$)'
forbidden_word='(AdMob|StoreKit|BillingClient|AppsInToss|Toss|NativeModules|AsyncStorage|Firestore|firestore|google-mobile-ads)'

violations=0
while IFS= read -r hit; do
  spec="$(printf '%s' "${hit}" | sed -E "s/.*['\"]([^'\"]+)['\"].*/\1/")"
  if printf '%s' "${spec}" | grep -qE "${forbidden_package}" || printf '%s' "${spec}" | grep -qE "${forbidden_word}"; then
    echo "${hit}"
    violations=1
  fi
done < <(grep -rnoE "${specifier_pattern}" "${scan_paths[@]}" || true)

if [ "${violations}" -ne 0 ]; then
  echo "Architecture boundary violation found in packages/product-core." >&2
  exit 1
fi

echo "Architecture boundary check passed."
