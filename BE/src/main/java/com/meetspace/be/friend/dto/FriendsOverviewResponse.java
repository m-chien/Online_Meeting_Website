package com.meetspace.be.friend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FriendsOverviewResponse {

    private List<FriendResponse> friends;
    private List<FriendResponse> incomingRequests;
    private List<FriendResponse> outgoingRequests;
}
