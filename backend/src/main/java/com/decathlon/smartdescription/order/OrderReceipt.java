package com.decathlon.smartdescription.order;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderReceipt(
        String reference,
        BigDecimal total,
        String currency,
        int itemCount,
        int unpricedItemCount,
        String status,
        Instant createdAt
) { }
