package com.decathlon.smartdescription.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.Optional;

@Component
public class ProductCatalog {
    private final JsonNode products;

    public ProductCatalog(ObjectMapper objectMapper) throws IOException {
        try (InputStream input = getClass().getResourceAsStream("/products.json")) {
            if (input == null) {
                throw new IllegalStateException("products.json was not found in the application resources.");
            }
            this.products = objectMapper.readTree(input).path("products");
        }
    }

    public JsonNode all() {
        return products;
    }

    public Optional<JsonNode> findById(String productId) {
        for (JsonNode product : products) {
            if (productId.equals(product.path("id").asText())) {
                return Optional.of(product);
            }
        }
        return Optional.empty();
    }
}
