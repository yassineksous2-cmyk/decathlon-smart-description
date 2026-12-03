package com.decathlon.smartdescription.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record OrderRequest(
        @NotNull @Valid Customer customer,
        @NotEmpty List<@Valid Item> items
) {
    public record Customer(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String address,
            @NotBlank String city,
            @NotBlank String postalCode
    ) { }

    public record Item(
            @NotBlank String productId,
            @NotBlank String name,
            String variant,
            @Min(1) int quantity
    ) { }
}
