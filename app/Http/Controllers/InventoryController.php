<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function index()
    {
        return response()->json(InventoryItem::all());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'item_condition' => 'required|string|max:255',
            'category' => 'required|string|max:255',
            'quantity' => 'required|integer|min:0',
            'threshold' => 'required|integer|min:0',
        ]);

        $existingItem = InventoryItem::whereRaw('LOWER(name) = ?', [strtolower($validated['name'])])
            ->where('item_condition', $validated['item_condition'])
            ->first();

        if ($existingItem) {
            $newQuantity = $existingItem->quantity + $validated['quantity'];
            $status = $newQuantity <= $existingItem->threshold ? 'Low Stock' : 'Available';
            if ($newQuantity == 0) {
                $status = 'Out of Stock';
            }
            
            $existingItem->update([
                'quantity' => $newQuantity,
                'status' => $status,
            ]);
            
            return response()->json($existingItem, 200);
        }

        $status = $validated['quantity'] <= $validated['threshold'] ? 'Low Stock' : 'Available';
        if ($validated['quantity'] == 0) {
            $status = 'Out of Stock';
        }

        $item = InventoryItem::create(array_merge($validated, ['status' => $status]));
        return response()->json($item, 201);
    }

    public function show($id)
    {
        return response()->json(InventoryItem::findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $item = InventoryItem::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'item_condition' => 'sometimes|required|string|max:255',
            'category' => 'sometimes|required|string|max:255',
            'quantity' => 'sometimes|required|integer|min:0',
            'threshold' => 'sometimes|required|integer|min:0',
        ]);

        if (isset($validated['quantity']) && isset($validated['threshold'])) {
            $status = $validated['quantity'] <= $validated['threshold'] ? 'Low Stock' : 'Available';
            if ($validated['quantity'] == 0) {
                $status = 'Out of Stock';
            }
            $validated['status'] = $status;
        } elseif (isset($validated['quantity'])) {
            $status = $validated['quantity'] <= $item->threshold ? 'Low Stock' : 'Available';
            if ($validated['quantity'] == 0) {
                $status = 'Out of Stock';
            }
            $validated['status'] = $status;
        }

        $item->update($validated);
        return response()->json($item);
    }

    public function destroy($id)
    {
        $item = InventoryItem::findOrFail($id);
        $item->delete();
        return response()->json(null, 204);
    }
}
