package com.carevia.wishlist.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.carevia.wishlist.service.WishlistService;
import com.carevia.shared.annotation.Authenticated;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;

@RestController
@RequestMapping("/api/v1/wishlist")
@Tag(name = "Wishlist", description = "Wishlist APIs")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    @Authenticated
    @Operation(summary = "Get wishlist devices")
    public ResponseEntity<?> getWishlist() {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(wishlistService.getWishlistDevices(accountId));
    }

    @GetMapping("/ids")
    @Authenticated
    public ResponseEntity<?> getWishlistIds() {
        // Sử dụng return ResponseEntity trực tiếp để tránh ném RuntimeException làm sập
        // App
        return SecurityUtils.getCurrentUserId()
                .map(accountId -> ResponseEntity.ok(wishlistService.getWishlistDeviceIds(accountId)))
                .orElse(ResponseEntity.status(401).build());
    }

    @PostMapping("/{deviceId}")
    @Authenticated
    @Operation(summary = "Add device to wishlist")
    public ResponseEntity<?> addToWishlist(@PathVariable("deviceId") Long deviceId) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        wishlistService.addToWishlist(accountId, deviceId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{deviceId}")
    @Authenticated
    @Operation(summary = "Remove device from wishlist")
    public ResponseEntity<?> removeFromWishlist(@PathVariable("deviceId") Long deviceId) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        wishlistService.removeFromWishlist(accountId, deviceId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/check/{deviceId}")
    @Authenticated
    @Operation(summary = "Check if device is in wishlist")
    public ResponseEntity<Boolean> isInWishlist(@PathVariable("deviceId") Long deviceId) {
        Long accountId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return ResponseEntity.ok(wishlistService.isInWishlist(accountId, deviceId));
    }
}
