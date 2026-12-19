package com.hust.sso.core.security;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static com.hust.sso.core.config.LabBffProperties.LOGIN_TRANSACTION_TTL;
import static java.nio.charset.StandardCharsets.US_ASCII;

final class LabProbeTransactions {
  private static final int LIMIT = 128;
  private static final SecureRandom RANDOM = new SecureRandom();
  private final Map<String, Transaction> pending = new HashMap<>();

  record Transaction(String state, String binding, String nonce, String verifier, String correlation,
                     Instant expiresAt) {}

  synchronized Optional<Transaction> start(String correlation, Instant now) {
    pending.values().removeIf(entry -> !now.isBefore(entry.expiresAt()));
    if (pending.size() >= LIMIT) return Optional.empty();
    var entry = new Transaction(randomValue(), randomValue(), randomValue(), randomValue(),
        correlation, now.plus(LOGIN_TRANSACTION_TTL));
    pending.put(entry.state(), entry);
    return Optional.of(entry);
  }

  synchronized Optional<Transaction> consume(String state, String binding, Instant now) {
    var known = pending.get(state);
    if (known == null || binding == null || binding.length() != known.binding().length()
        || !MessageDigest.isEqual(binding.getBytes(US_ASCII), known.binding().getBytes(US_ASCII))) {
      return Optional.empty();
    }
    pending.remove(state);
    return now.isBefore(known.expiresAt()) ? Optional.of(known) : Optional.empty();
  }

  static String randomValue() {
    byte[] bytes = new byte[32];
    RANDOM.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }
}
