from __future__ import annotations

import ast
import re


_TOPIC_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Binary Search", ("binary search", "bisect", "lower_bound", "upper_bound", "rotated", "mid")),
    ("Heaps", ("heapify", "heapq", "priority queue", "kth largest", "min-heap", "max-heap")),
    ("Linked List", ("linked list", "dll", "doubly linked", "node.next", "listnode", "add two numbers")),
    ("Recursion", ("recursive", "recursion", "atoi", "backtrack", "dfs", "memo")),
    ("Dynamic Programming", ("dp", "knapsack", "tabulation", "subsequence")),
    ("Graphs", ("bfs", "shortest path", "topological", "dijkstra", "adjacency")),
    ("Trees", ("bst", "binary tree", "inorder", "preorder", "level order", "treenode")),
    ("Stacks & Queues", ("monotonic stack", "next greater", "deque", "queue")),
    ("Arrays", ("sort", "counting sort", "two pointer", "sliding window", "subarray", "array")),
)


def detect_dsa_topic(message: str, code: str | None = None) -> str:
    """Classifies a DSA commit message and optional Python source into a canonical topic."""
    haystack = f"{message}\n{code or ''}".lower()
    for topic, keywords in _TOPIC_RULES:
        if any(kw in haystack for kw in keywords):
            return topic
    return "Arrays"


class _LoopDepthVisitor(ast.NodeVisitor):
    """AST visitor measuring loop nesting depth, mid-halving patterns, heapq use, and self-recursion."""

    def __init__(self) -> None:
        self.current_loop_depth = 0
        self.max_loop_depth = 0
        self.has_halving_step = False
        self.has_heapq = False
        self.has_sort = False
        self.fn_names: set[str] = set()
        self.recursive_calls = 0
        self._active_fn: str | None = None
        self._calls_inside_active_fn = 0
        self.max_recursive_branching = 0

    def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
        self.fn_names.add(node.name)
        prev_fn = self._active_fn
        prev_calls = self._calls_inside_active_fn
        self._active_fn = node.name
        self._calls_inside_active_fn = 0
        self.generic_visit(node)
        self.max_recursive_branching = max(
            self.max_recursive_branching, self._calls_inside_active_fn
        )
        self._active_fn = prev_fn
        self._calls_inside_active_fn = prev_calls

    def _visit_loop(self, node: ast.AST) -> None:
        self.current_loop_depth += 1
        self.max_loop_depth = max(self.max_loop_depth, self.current_loop_depth)
        self.generic_visit(node)
        self.current_loop_depth -= 1

    def visit_For(self, node: ast.For) -> None:
        self._visit_loop(node)

    def visit_While(self, node: ast.While) -> None:
        self._visit_loop(node)

    def visit_BinOp(self, node: ast.BinOp) -> None:
        if isinstance(node.op, (ast.FloorDiv, ast.RShift, ast.Mult)):
            if isinstance(node.right, ast.Constant) and node.right.value in (1, 2):
                self.has_halving_step = True
        self.generic_visit(node)

    def visit_AugAssign(self, node: ast.AugAssign) -> None:
        if isinstance(node.op, (ast.FloorDiv, ast.RShift, ast.Mult)):
            if isinstance(node.value, ast.Constant) and node.value.value in (1, 2):
                self.has_halving_step = True
        self.generic_visit(node)

    def visit_Call(self, node: ast.Call) -> None:
        if isinstance(node.func, ast.Attribute):
            if node.func.attr in ("sort", "heappush", "heappop", "heapify"):
                if node.func.attr == "sort":
                    self.has_sort = True
                else:
                    self.has_heapq = True
        elif isinstance(node.func, ast.Name):
            if node.func.id == "sorted":
                self.has_sort = True
            if self._active_fn and node.func.id == self._active_fn:
                self.recursive_calls += 1
                self._calls_inside_active_fn += 1
        self.generic_visit(node)


def analyze_python_solution(source_code: str | None, commit_message: str = "") -> str:
    """Infers big-O time complexity statically from Python AST heuristics with safe fallback."""
    if source_code and source_code.strip():
        try:
            tree = ast.parse(source_code)
            visitor = _LoopDepthVisitor()
            visitor.visit(tree)

            if visitor.max_loop_depth >= 3:
                return "O(n^3)"
            if visitor.max_loop_depth == 2:
                return "O(n^2)"
            if visitor.max_loop_depth == 1:
                if visitor.has_halving_step and not visitor.has_sort:
                    return "O(log n)"
                if visitor.has_sort or visitor.has_heapq:
                    return "O(n log n)"
                return "O(n)"
            if visitor.recursive_calls > 0:
                if visitor.max_recursive_branching >= 2:
                    return "O(2^n)"
                if visitor.has_halving_step:
                    return "O(log n)"
                return "O(n)"
            if visitor.has_heapq:
                return "O(log n)"
            if visitor.has_sort:
                return "O(n log n)"
            return "O(1)"
        except SyntaxError:
            pass

    lowered = commit_message.lower()
    if any(k in lowered for k in ("binary search", "heapify", "log n")):
        return "O(log n)"
    if re.search(r"\bcounting sort\b", lowered):
        return "O(n + k)"
    if any(k in lowered for k in ("initial", "setup", "readme")):
        return "O(1)"
    return "O(n)"
