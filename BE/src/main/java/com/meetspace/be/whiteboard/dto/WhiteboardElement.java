package com.meetspace.be.whiteboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WhiteboardElement {

    private String id;
    private String type; // pen, highlighter, line, arrow, rect, ellipse, note, eraser
    private String color;
    private double strokeWidth;
    private List<Point> points;
    private Double x;
    private Double y;
    private Double x2;
    private Double y2;
    private String text;
    private String authorId;
    private String authorName;
    private Long createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Point {
        private double x;
        private double y;
    }
}
