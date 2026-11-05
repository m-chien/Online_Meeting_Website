package com.meetspace.be.common.util;

import java.security.SecureRandom;

public final class CodeGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String ALPHANUMERIC = "abcdefghijklmnopqrstuvwxyz0123456789";

    private CodeGenerator() {
    }

    public static String generateMeetingCode() {
        // Generates format: msp-xxx-xxx (9 characters total after prefix)
        return String.format("msp-%s-%s", randomString(3), randomString(3));
    }

    public static String generateToken(final int length) {
        return randomString(length);
    }

    private static String randomString(final int length) {
        final StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHANUMERIC.charAt(RANDOM.nextInt(ALPHANUMERIC.length())));
        }
        return sb.toString();
    }
}

