package com.carevia.user.mapper;


import com.carevia.user.entity.Account;
import com.carevia.user.entity.Client;
import com.carevia.user.entity.Staff;
import com.carevia.shared.constant.AccountStatus;
import com.carevia.auth.dto.RegisterRequest;
import com.carevia.auth.dto.RegisterResponse;
import com.carevia.auth.dto.ResLoginDTO;
import com.carevia.user.dto.AccountProfileResponse;
import com.carevia.user.dto.AccountResponse;


public class AccountMapper {

    public static Account toEntity(RegisterRequest registerRequest) {
        return Account.builder()
                .email(registerRequest.getEmail())
                .role(registerRequest.getRole())
                .username(registerRequest.getUsername())
                .passwordHash(registerRequest.getPassword())
                .status(AccountStatus.PENDING_EMAIL)
                .langKey(registerRequest.getLangKey() != null ? registerRequest.getLangKey() : "en")
                .build();
    }

    public static RegisterResponse toResponse(Account account) {
        return RegisterResponse.builder()
                .id(account.getId())
                .email(account.getEmail())
                .username(account.getUsername())
                .role(account.getRole())
                .status(account.getStatus())
                .avatarUrl(account.getAvatarUrl())
                .createdAt(account.getCreatedAt())
                .langKey(account.getLangKey())
                .build();
    }

    public static ResLoginDTO clientToResLoginDTO(Client client) {
        return ResLoginDTO.builder()
                .user(ResLoginDTO.UserInfo.builder()
                        .id(client.getAccount().getId())
                        .username(client.getAccount().getUsername())
                        .email(client.getAccount().getEmail())
                        .role(client.getAccount().getRole())
                        .fullName(client.getFullName())
                        .avatarUrl(client.getAccount().getAvatarUrl())
                        .status(client.getAccount().getStatus())
                        .langKey(client.getAccount().getLangKey())
                        .build())
                .build();
    }

    public static ResLoginDTO staffToResLoginDTO(Staff staff) {
        return ResLoginDTO.builder()
                .user(ResLoginDTO.UserInfo.builder()
                        .id(staff.getAccount().getId())
                        .username(staff.getAccount().getUsername())
                        .email(staff.getAccount().getEmail())
                        .role(staff.getAccount().getRole())
                        .avatarUrl(staff.getAccount().getAvatarUrl())
                        .fullName(staff.getFullName())
                        .status(staff.getAccount().getStatus())
                        .brandId(staff.getBrand() != null ? staff.getBrand().getId() : null)
                        .brandName(staff.getBrand() != null ? staff.getBrand().getName() : null)
                        .requestedBrandName(staff.getRequestedBrandName())
                        .requestedBrandDescription(staff.getRequestedBrandDescription())
                        .langKey(staff.getAccount().getLangKey())
                        .build())
                .build();
    }

    public static ResLoginDTO adminToResLoginDTO( Account admin) {
        return ResLoginDTO.builder()
                .user(ResLoginDTO.UserInfo.builder()
                        .id(admin.getId())
                        .username(admin.getUsername())
                        .email(admin.getEmail())
                        .role(admin.getRole())
                        .avatarUrl(admin.getAvatarUrl())
                        .status(admin.getStatus())
                        .langKey(admin.getLangKey())
                        .build())
                .build();
    }

    public static AccountProfileResponse toProfileResponse(Account account, AccountProfileResponse.Profile profile) {
        return AccountProfileResponse.builder()
                .accountId(account.getId())
                .lastLoginAt(account.getLastLoginAt())
                .email(account.getEmail())
                .username(account.getUsername())
                .role(account.getRole())
                .status(account.getStatus())
                .avatarUrl(account.getAvatarUrl())
                .profile(profile)
                .build();
    }

    public static AccountResponse toAccountResponse(Account account) {
                return toAccountResponse(account, null);
        }

        public static AccountResponse toAccountResponse(Account account, Staff staff) {
        return AccountResponse.builder()
                .accountId(account.getId())
                .username(account.getUsername())
                .email(account.getEmail())
                .role(account.getRole())
                .status(account.getStatus())
                .avatarUrl(account.getAvatarUrl())
                .lastLoginAt(account.getLastLoginAt())
                .createdAt(account.getCreatedAt())
                                .brandId(staff != null && staff.getBrand() != null ? staff.getBrand().getId() : null)
                                .brandName(staff != null && staff.getBrand() != null ? staff.getBrand().getName() : null)
                                .requestedBrandName(staff != null ? staff.getRequestedBrandName() : null)
                                .requestedBrandDescription(staff != null ? staff.getRequestedBrandDescription() : null)
                .build();
    }


}

