package com.decathlon.smartdescription.order;

import com.decathlon.smartdescription.catalog.ProductCatalog;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OrderService {
    private final ProductCatalog catalog;
    private final Map<String, OrderReceipt> orders = new ConcurrentHashMap<>();

    public OrderService(ProductCatalog catalog) {
        this.catalog = catalog;
    }

    public OrderReceipt placeDemoOrder(OrderRequest request) {
        BigDecimal total = BigDecimal.ZERO;
        int itemCount = 0;
        int unpricedItemCount = 0;

        for (OrderRequest.Item item : request.items()) {
            itemCount += item.quantity();
            Optional<JsonNode> product = catalog.findById(item.productId());
            if (product.isPresent()) {
                BigDecimal unitPrice = BigDecimal.valueOf(product.get().path("price").asDouble())
                        .setScale(2, RoundingMode.HALF_UP);
                total = total.add(unitPrice.multiply(BigDecimal.valueOf(item.quantity())));
            } else if ("accessory".equals(item.productId())) {
                unpricedItemCount += item.quantity();
            } else {
                throw new IllegalArgumentException("Unknown product: " + item.productId());
            }
        }

        String reference = "DEMO-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        OrderReceipt receipt = new OrderReceipt(
                reference,
                total.setScale(2, RoundingMode.HALF_UP),
                "EUR",
                itemCount,
                unpricedItemCount,
                "DEMO_CONFIRMED",
                Instant.now()
        );
        orders.put(reference, receipt);
        return receipt;
    }

    public Optional<OrderReceipt> findByReference(String reference) {
        return Optional.ofNullable(orders.get(reference));
    }
}
